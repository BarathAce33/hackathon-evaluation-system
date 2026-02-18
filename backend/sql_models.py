from sqlalchemy import Column, String, Float, Integer, DateTime, JSON, Text
from datetime import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, index=True)
    name = Column(String)
    role = Column(String)

class Exam(Base):
    __tablename__ = "exams"
    id = Column(String, primary_key=True, index=True)
    title = Column(String)
    subject = Column(String)
    teacher_id = Column(String, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    textbook_path = Column(String, nullable=True)
    question_paper_path = Column(String, nullable=True)
    # Store questions as a JSON list
    questions = Column(JSON, default=[]) 
    strictness = Column(String, default="medium")

class Submission(Base):
    __tablename__ = "submissions"
    id = Column(String, primary_key=True, index=True)
    exam_id = Column(String, index=True)
    student_id = Column(String, index=True)
    student_name = Column(String)
    file_path = Column(String)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="pending")
    # Store result (score, feedback, etc.) as JSON
    result = Column(JSON, nullable=True) 
