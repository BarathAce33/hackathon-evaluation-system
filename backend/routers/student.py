from fastapi import APIRouter, HTTPException, Depends
from typing import List
from sqlalchemy.orm import Session

from .. import sql_models
from ..database import get_db

router = APIRouter()

@router.get("/submissions/{student_id}")
async def list_student_submissions(student_id: str, db: Session = Depends(get_db)):
    return db.query(sql_models.Submission).filter(sql_models.Submission.student_id == student_id).all()

@router.get("/submission/{submission_id}")
async def get_submission_detail(submission_id: str, db: Session = Depends(get_db)):
    submission = db.query(sql_models.Submission).filter(sql_models.Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission
