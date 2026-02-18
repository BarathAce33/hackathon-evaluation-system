from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from uuid import uuid4

def generate_id():
    return str(uuid4())

class User(BaseModel):
    id: str
    name: str
    role: str # "teacher" or "student"

class Question(BaseModel):
    id: str = "1"
    text: str
    max_marks: int
    concept_keywords: List[str] = []

class Exam(BaseModel):
    id: str = ""
    title: str
    subject: str
    teacher_id: str
    created_at: datetime = datetime.now()
    textbook_path: Optional[str] = None
    question_paper_path: Optional[str] = None
    questions: List[Question] = [] 
    strictness: str = "medium" # easy, medium, hard

class GradeFeedback(BaseModel):
    question_id: str
    score: float
    max_marks: float
    feedback_text: str
    missing_concepts: List[str]
    improvement_suggestion: str

class SubmissionResult(BaseModel):
    total_score: float
    max_score: float
    question_feedback: List[GradeFeedback]
    overall_feedback: str

class StudentSubmission(BaseModel):
    id: str = ""
    exam_id: str
    student_id: str
    student_name: str
    file_path: str
    submitted_at: datetime = datetime.now()
    status: str = "pending" # pending, graded
    result: Optional[SubmissionResult] = None
