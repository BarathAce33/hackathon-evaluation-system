from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from typing import List
import shutil
import os
from uuid import uuid4
from sqlalchemy.orm import Session

from .. import sql_models
from ..database import get_db
from ..models import Exam, Question, StudentSubmission, SubmissionResult, GradeFeedback
from ..services.ocr_service import extract_text_from_file
from ..services.rag_service import add_to_vector_store, retrieve_context
from ..services.grader_service import grade_submission

router = APIRouter()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.get("/exams")
async def list_exams(db: Session = Depends(get_db)):
    return db.query(sql_models.Exam).all()

@router.post("/exams")
async def create_exam(title: str = Form(...), subject: str = Form(...), teacher_id: str = Form(...), strictness: str = Form("medium"), db: Session = Depends(get_db)):
    exam_id = str(uuid4())
    new_exam = sql_models.Exam(
        id=exam_id,
        title=title,
        subject=subject,
        teacher_id=teacher_id,
        strictness=strictness
    )
    db.add(new_exam)
    db.commit()
    db.refresh(new_exam)
    return new_exam

@router.post("/exams/{exam_id}/textbook")
async def upload_textbook(exam_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    exam = db.query(sql_models.Exam).filter(sql_models.Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    file_path = os.path.join(UPLOAD_DIR, f"{exam_id}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Ingest to RAG
    try:
        add_to_vector_store(file_path, collection_name=exam_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG Ingestion failed: {str(e)}")

    # Update DB
    exam.textbook_path = file_path
    db.commit()
    
    return {"message": "Textbook uploaded and ingested", "path": file_path}

@router.post("/exams/{exam_id}/grade")
async def grade_student_answer(exam_id: str, student_id: str = Form(...), student_name: str = Form(...), question_file: UploadFile = File(...), file: UploadFile = File(...), db: Session = Depends(get_db)):
    # 1. Save Student File
    file_path = os.path.join(UPLOAD_DIR, f"{exam_id}_{student_id}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # 2. OCR on Student Answer
    extracted_text = extract_text_from_file(open(file_path, "rb").read(), file.filename)
    print(f"DEBUG: Extracted Student Answer Text ({len(extracted_text)} chars): {extracted_text[:100]}...")
    
    # 3. Process Question File (Moved up to provide context for OCR correction)
    question_file_path = os.path.join(UPLOAD_DIR, f"{exam_id}_question_{question_file.filename}")
    with open(question_file_path, "wb") as buffer:
        shutil.copyfileobj(question_file.file, buffer)
        
    question_text = extract_text_from_file(open(question_file_path, "rb").read(), question_file.filename)
    print(f"DEBUG: Extracted Question Text: {question_text}")
    
    if not question_text.strip():
         raise HTTPException(status_code=400, detail="Could not extract text from Question file. Please ensure it is legible.")

    # NEW: OCR Correction with Question Context
    from ..services.ocr_service import correct_ocr_errors
    corrected_text = correct_ocr_errors(extracted_text, question_context=question_text)
    print(f"DEBUG: Corrected Text ({len(corrected_text)} chars): {corrected_text[:100]}...")
    
    if not question_text.strip():
         raise HTTPException(status_code=400, detail="Could not extract text from Question file. Please ensure it is legible.")
    
    # 4. RAG Retrieval
    docs = retrieve_context(question_text, collection_name=exam_id)
    context_text = "\n".join([d[0].page_content for d in docs])
    
    # 5. LLM Grading
    exam = db.query(sql_models.Exam).filter(sql_models.Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found. Please create a new exam.")
    strictness = exam.strictness or "medium"
    
    try:
        print(f"DEBUG: Calling grade_submission with strictness={strictness}")
        grading_result = grade_submission(question_text, context_text, corrected_text, 10, strictness)
        print(f"DEBUG: grading_result type: {type(grading_result)}")
        print(f"DEBUG: grading_result content: {grading_result}")
    except Exception as e:
        print(f"DEBUG: Exception during grading: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Grading Failed: {str(e)}")

    # Create detailed feedback item (Mapping new structure to old SQL model for now)
    # The SQL model expects a list of GradeFeedback objects but the SubmissionResult stores it.
    # We will adapt the new result to fit into the existing DB structure 
    # OR update the DB structure. Check SQL models?
    # sql_models.Submission.result is JSON, so we can store the whole dict.
    
    # Construct a legacy-compatible feedback item for the frontend to show at least something if it expects specific fields
    # But ideally we just store the whole new JSON.
    
    rubric_data = grading_result.get("rubric_score", {})
    gap_data = grading_result.get("gap_analysis", {})
    comparison_data = grading_result.get("comparison", {})
    
    feedback_item = GradeFeedback(
        question_id=question_text[:20] + "...", 
        score=grading_result.get("final_marks", 0),
        max_marks=10,
        feedback_text=grading_result.get("feedback", ""),
        missing_concepts=gap_data.get("missing_concepts", []),
        improvement_suggestion="\n".join(gap_data.get("logical_gaps", []) + comparison_data.get("weaknesses", []))
    )

    # 6. Save Result
    submission_id = str(uuid4())
    result = SubmissionResult(
        total_score=grading_result.get("final_marks", 0),
        max_score=10,
        question_feedback=[feedback_item], 
        overall_feedback=grading_result.get("feedback", "")
    )
    
    # We also want to save the full detailed result for future display
    full_result_dict = result.dict()
    full_result_dict["details"] = grading_result # Embed full new structure
    
    # Save to SQLite
    new_submission = sql_models.Submission(
        id=submission_id,
        exam_id=exam_id,
        student_id=student_id,
        student_name=student_name,
        file_path=file_path,
        status="graded",
        result=full_result_dict # Store extended JSON
    )
    db.add(new_submission)
    db.commit()
    db.refresh(new_submission)
    
    return new_submission
