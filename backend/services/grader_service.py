import os
import time
import random
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from typing import List, Optional
from .llm_factory import get_llm

# Define Pydantic models for structured output

class GapAnalysis(BaseModel):
    missing_keywords: List[str] = Field(description="Keywords present in textbook/optimal answer but missing in student answer.")
    missing_concepts: List[str] = Field(description="Key concepts or logical steps missing.")
    logical_gaps: List[str] = Field(description="Gaps in reasoning or flow.")

class RubricScore(BaseModel):
    score: int = Field(description="Score from 1 to 5 based on strict rubric.")
    justification: str = Field(description="Detailed reason for this rubric score.")

class ComparisonSummary(BaseModel):
    strengths: List[str] = Field(description="What the student got right.")
    weaknesses: List[str] = Field(description="Where the student answer was weak or incorrect.")
    missing_concepts: List[str] = Field(description="Major missing concepts.")

class EvaluationOutput(BaseModel):
    optimal_answer: str = Field(description="The generated optimal answer based on textbook context.")
    comparison: ComparisonSummary
    rubric_score: RubricScore
    gap_analysis: GapAnalysis
    final_marks: float = Field(description="Final calculated marks based on rubric and max marks.")
    feedback: str = Field(description="Constructive, grade-appropriate feedback for the student.")

def generate_optimal_answer(llm, question: str, context: str, strictness: str) -> str:
    """Step 4: Generate Optimal Answer via RAG"""
    template = """You are an Expert Subject Matter Teacher.
    Using ONLY the provided textbook context, formulate the OPTIMAL, perfect answer to the question.
    
    Context:
    {context}
    
    Question: {question}
    Strictness: {strictness}
    
    The answer must:
    1. Be comprehensive and accurate based *only* on the context.
    2. Use specific terminology from the text.
    3. Be structured logically.
    
    Optimal Answer:"""
    
    prompt = ChatPromptTemplate.from_template(template)
    messages = prompt.format_messages(context=context, question=question, strictness=strictness)
    response = llm.invoke(messages)
    return response.content

def grade_submission(question_text: str, context_text: str, student_answer: str, max_marks: int, strictness: str):
    # Truncate inputs to avoid TPM limits (Groq Llama-3.1-8b has 6k TPM)
    # 1 token ~= 4 chars.
    # Target: ~1500 tokens per call max.
    
    # Truncate Question (max 1000 chars / ~250 tokens)
    if len(question_text) > 1000:
        question_text = question_text[:1000] + "...(truncated)"
    
    # Truncate Context (max 2000 chars / ~500 tokens)
    if len(context_text) > 2000:
        context_text = context_text[:2000] + "...(truncated)"
        
    # Truncate Student Answer (max 2000 chars / ~500 tokens)
    if len(student_answer) > 2000:
        student_answer = student_answer[:2000] + "...(truncated)"
        
    llm = get_llm()
    
    if not llm:
        # Mock response if no API key
        return {
            "optimal_answer": "Mock Optimal Answer",
            "comparison": {"strengths": [], "weaknesses": [], "missing_concepts": []},
            "rubric_score": {"score": 3, "justification": "Mock Justification"},
            "gap_analysis": {"missing_keywords": [], "missing_concepts": [], "logical_gaps": []},
            "final_marks": max_marks * 0.5,
            "feedback": "Mock Feedback: System is missing API Keys."
        }
    
    # Guardrails for invalid inputs
    if not student_answer or not student_answer.strip():
        return {
            "optimal_answer": "N/A",
            "comparison": {"strengths": [], "weaknesses": ["No answer provided"], "missing_concepts": ["All"]},
            "rubric_score": {"score": 1, "justification": "No answer provided."},
            "gap_analysis": {"missing_keywords": [], "missing_concepts": [], "logical_gaps": []},
            "final_marks": 0,
            "feedback": "No answer was detected. Please ensure your upload is legible."
        }
        
    if "[OCR FAILED" in student_answer:
        return {
            "optimal_answer": "N/A",
            "comparison": {"strengths": [], "weaknesses": ["OCR Failed"], "missing_concepts": ["All"]},
            "rubric_score": {"score": 1, "justification": "Could not read text."},
            "gap_analysis": {"missing_keywords": [], "missing_concepts": [], "logical_gaps": []},
            "final_marks": 0,
            "feedback": "System could not read your handwriting. Please upload a clearer image or a text file."
        }
    
    # Step 4: Generate Optimal Answer
    optimal_answer = generate_optimal_answer(llm, question_text, context_text, strictness)
    
    # Define Strictness Logic
    strictness_guidelines = {
        "easy": """
        - MODE: EASY / LENIENT / BONUS
        - BASELINE: Give at least 2/5 just for attempting.
        - INFLATE scores: If the answer is vaguely correct, give 4/5 or 5/5.
        - IGNORE all missing keywords compared to the optimal answer.
        - Focus ONLY on the student's intent.
        """,
        "medium": """
        - MODE: MEDIUM / STANDARD
        - Grade fairly based on the rubric.
        - Give partial credit (e.g., 2.5/5) for partial answers.
        - Deduct marks for missing key concepts (e.g., -1 per missing concept).
        """,
        "strict": """
        - MODE: STRICT / HARSH / PENALTY
        - START at 5/5 and DEDUCT aggressively for every flaw.
        - If ANY keyword from the optimal answer is missing -> Max Score 3/5.
        - If there is a typo -> Max Score 4/5.
        - If the answer is brief -> Max Score 2/5.
        - BE RUTHLESS.
        """
    }
    
    guideline = strictness_guidelines.get(strictness.lower(), strictness_guidelines["medium"])
    
    template = """You are a Strict AI Evaluator. Follow this Process EXACTLY:
    
    STRICTNESS GUIDELINES:
    {guideline}

    1. **Compare**: Compare the Student Answer against the Optimal Answer (derived from textbook).
    2. **Rubric Grading**: Assign a score from 1-5 based on this rubric:
       - 1: Very low relevance / Mostly incorrect
       - 2: Some relevance but missing core concepts
       - 3: Conceptually correct but lacks depth
       - 4: Clear answer but missing one or two textbook terms
       - 5: Fully correct, uses textbook terms, full context
    3. **Calculate Marks**: 
       - First, determine the Rubric Score (1.0 to 5.0).
       - Then, calculate Final Marks using this Formula: (Rubric Score / 5) * {max_marks}
       - EXAMPLE: If Rubric Score is 3.6 and Max Marks is 10, then Final Marks = (3.6 / 5) * 10 = 7.2
       - CRITICAL: Final Marks MUST NOT exceed {max_marks}.
    4. **Gap Analysis**: Identify missing keywords and logical gaps.
    5. **Feedback**: Write constructive feedback based on the gaps.

    Context (Textbook):
    {context}

    Optimal Answer (Standard):
    {optimal_answer}

    Question: {question}
    Student Answer (OCR Corrected):
    {student_answer}
    
    Strictness Level: {strictness}

    Output MUST be a single valid JSON object with NO wrapping markdown (no ```json). 
    Use this exact structure:
    {{
        "optimal_answer": "The ideal answer based on context...",
        "comparison": {{
            "strengths": ["List of strengths"],
            "weaknesses": ["List of weaknesses"],
            "missing_concepts": ["List of missing concepts"]
        }},
        "rubric_score": {{
            "score": 0.0,
            "justification": "Detailed reason for score based on rubric..."
        }},
        "gap_analysis": {{
            "missing_keywords": ["keyword1", "keyword2"],
            "missing_concepts": ["concept1"],
            "logical_gaps": ["gap1"]
        }},
        "final_marks": 0.0,
        "feedback": "Constructive feedback for student..."
    }}
    """
    
    prompt = ChatPromptTemplate.from_template(template)
    messages = prompt.format_messages(
        context=context_text,
        optimal_answer=optimal_answer,
        question=question_text,
        student_answer=student_answer,
        strictness=strictness,
        guideline=guideline,
        max_marks=max_marks
    )
    
    max_retries = 3
    import json
    import re
    
    for attempt in range(max_retries):
        try:
            response = llm.invoke(messages)
            print(f"\n[DEBUG] Raw LLM Response:\n{response.content}\n")
            
            # Improved JSON extraction using regex
            content = response.content.strip()
            json_match = re.search(r'\{.*\}', content, re.DOTALL)
            if json_match:
                content = json_match.group(0)
            else:
                # Fallback: try to find start/end brackets manually
                start = content.find('{')
                end = content.rfind('}') + 1
                if start != -1 and end != 0:
                    content = content[start:end]
            
            try:
                result = json.loads(content)
            except json.JSONDecodeError:
                # Last resort: try to clean up common markdown issues
                content = content.replace("```json", "").replace("```", "").strip()
                result = json.loads(content)
            
            # Ensure keys exist
            if "final_marks" not in result:
                # Try to salvage or default
                score = result.get("rubric_score", {}).get("score", 0)
                result["final_marks"] = (score / 5) * max_marks
                
            # SAFETY CLAMP: Ensure final marks do not exceed max_marks
            if result["final_marks"] > max_marks:
                result["final_marks"] = max_marks
                
            # Ensure optimal answer is included if LLM forgot it
            if not result.get("optimal_answer"):
                result["optimal_answer"] = optimal_answer
            return result
        except Exception as e:
            print(f"Grading Error (Attempt {attempt+1}): {e}")
            if attempt < max_retries - 1:
                time.sleep(2)
                continue
            raise e
