import easyocr
import numpy as np
from PIL import Image
import io
import fitz  # PyMuPDF
from .llm_factory import get_llm
from langchain_core.prompts import ChatPromptTemplate

# Initialize reader once (it loads model into memory)
# Using English by default
reader = easyocr.Reader(['en'])

def correct_ocr_errors(text: str, question_context: str = "") -> str:
    """
    Uses an LLM to correct OCR errors without changing the student's intent.
    Useful for fixing typos, merged words, or misread characters.
    """
    llm = get_llm()
    if not llm:
        return text  # Fallback if no LLM
        
    template = """You are an OCR Post-Processing Expert.
    Your task is to correct OCR errors in the following student answer text.
    
    Context (The question asked to the student):
    {question}
    
    Instructions:
    1. Fix typos, merged words, and misread characters (e.g., '1' vs 'l', '0' vs 'O').
    2. Use the Question Context to infer the likely intended words if the text is garbled.
    3. Preserve the original meaning and intent completely.
    4. Do NOT add new information or rephrase unless necessary for readability.
    5. If the text is completely unintelligible, return it as is.

    Raw OCR Text:
    {text}

    Corrected Text:
    """
    
    prompt = ChatPromptTemplate.from_template(template)
    messages = prompt.format_messages(text=text, question=question_context if question_context else "General knowledge")
    
    try:
        response = llm.invoke(messages)
        return response.content.strip()
    except Exception as e:
        print(f"OCR Correction Failed: {e}")
        with open("uploads/ocr_error.log", "a") as f: f.write(f"OCR Correction Failed: {e}\n")
        return text

import cv2

def preprocess_image(image_np):
    """
    Enhance image for OCR using Otsu's Binarization (Best performer in tests).
    """
    # Convert to grayscale
    gray = cv2.cvtColor(image_np, cv2.COLOR_RGB2GRAY)
    
    # Gaussian Blur to remove noise before Otsu
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    
    # Otsu's Binarization
    # It automatically calculates the optimal threshold value
    ret, thresh = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    
    return thresh

import base64
from langchain_core.messages import HumanMessage

def encode_image(image_bytes):
    return base64.b64encode(image_bytes).decode('utf-8')

def extract_text_with_llm(llm, image_bytes, mime_type="image/png"):
    try:
        image_data = encode_image(image_bytes)
        message = HumanMessage(
            content=[
                {"type": "text", "text": "Transcribe the handwritten text in this image exactly. Do not add any commentary, just key out the text found in the image."},
                {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{image_data}"}}
            ]
        )
        response = llm.invoke([message])
        return response.content
    except Exception as e:
        print(f"Multimodal OCR Failed: {e}")
        with open("uploads/ocr_error.log", "a") as f: f.write(f"Multimodal OCR Failed: {e}\n")
        return None

import os

def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    # Try Multimodal LLM first (much better for handwriting)
    llm = get_llm()
    use_multimodal = False
    
    print(f"DEBUG: OCR Service - LLM Object: {llm}")
    
    # Check if the LLM supports images (Gemini or GPT-4o)
    if llm:
        # Inspect all possible attributes
        m1 = getattr(llm, "model_name", "")
        m2 = getattr(llm, "model", "")
        model_name = (m1 or m2).lower()
        print(f"DEBUG: OCR Service - Detected Model Name: '{model_name}'")
        
        if "gemini" in model_name or "gpt-4" in model_name or "vision" in model_name:
            use_multimodal = True
            print(f"DEBUG: Using Multimodal LLM ({model_name}) for OCR")
        else:
            print(f"DEBUG: Model '{model_name}' generally not multimodal or not recognized.")
    else:
        print("DEBUG: No LLM available for OCR.")

    try:
        debug_filename = f"uploads/debug_ocr_{os.path.basename(filename)}.txt"
        
        if filename.lower().endswith('.pdf'):
            # Try extracting text directly first (fastest)
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            text = ""
            for page in doc:
                text += page.get_text()
            
            # If text is sufficient, return it
            if len(text.strip()) > 50:
                with open(debug_filename, "w") as f: f.write(text)
                return text
            
            # Fallback: OCR on each page
            ocr_text = ""
            for i, page in enumerate(doc):
                
                if use_multimodal:
                    print(f"DEBUG: Multimodal OCR Processing page {i+1}/{len(doc)}...")
                    # Use 1x zoom and JPEG for LLM to keep size down
                    pix = page.get_pixmap(matrix=fitz.Matrix(1, 1))
                    img_bytes = pix.tobytes("jpeg", jpg_quality=85)
                    
                    page_text = extract_text_with_llm(llm, img_bytes, mime_type="image/jpeg")
                    if page_text:
                        ocr_text += page_text + "\n"
                        continue
                    else:
                        with open("uploads/ocr_error.log", "a") as f: f.write("Multimodal returned None/Failed\n")
                
                # Standard OCR (EasyOCR + Tesseract Fallback)
                print(f"DEBUG: Standard OCR Processing page {i+1}/{len(doc)}...")
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
                img_bytes = pix.tobytes("png")
                image_np = np.array(Image.open(io.BytesIO(img_bytes)))
                
                # Preprocess
                processed_img = preprocess_image(image_np)
                
                # 1. Try EasyOCR first
                easy_result = reader.readtext(processed_img, detail=0, paragraph=True)
                easy_text = " ".join(easy_result).strip()
                
                # 2. Try Tesseract as comparison/fallback
                try:
                    import pytesseract
                    # Configure Tesseract to assume a block of text (psm 6)
                    tess_text = pytesseract.image_to_string(processed_img, config='--psm 6')
                except Exception as e:
                    print(f"Tesseract Error: {e}")
                    tess_text = ""
                
                # Decision logic
                if len(tess_text) > len(easy_text) * 1.2:
                    ocr_text += tess_text + "\n"
                else:
                    ocr_text += easy_text + "\n"
            
            final_text = ocr_text if ocr_text.strip() else "[OCR FAILED TO EXTRACT TEXT]"
            with open(debug_filename, "w") as f: f.write(final_text)
            return final_text

        elif filename.lower().endswith('.txt'):
            return file_bytes.decode('utf-8', errors='ignore')
            
        else:
            # Image
            print(f"DEBUG: Processing Image file: {filename}")
            
            if use_multimodal:
                # Resize if too large? 
                # For now assume single image upload might be okay if not huge.
                # But better safe:
                image = Image.open(io.BytesIO(file_bytes))
                # Resize to max dimension 512 to save tokens/size and avoid 413
                max_dim = 512
                if max(image.size) > max_dim:
                    image.thumbnail((max_dim, max_dim))
                
                buf = io.BytesIO()
                image.save(buf, format="JPEG", quality=85)
                optimized_bytes = buf.getvalue()
                
                extracted = extract_text_with_llm(llm, optimized_bytes, mime_type="image/jpeg")
                if extracted:
                    with open(debug_filename, "w") as f: f.write(extracted)
                    return extracted
                else:
                    with open("uploads/ocr_error.log", "a") as f: f.write("Multimodal returned None/Failed\n")
            
            image = Image.open(io.BytesIO(file_bytes))
            image_np = np.array(image)
            image_np = preprocess_image(image_np)
            result = reader.readtext(image_np, detail=0, paragraph=True)
            text = " ".join(result)
            
            with open(debug_filename, "w") as f: f.write(text)
            return text
    except Exception as e:
        print(f"OCR Error: {e}")
        return ""
