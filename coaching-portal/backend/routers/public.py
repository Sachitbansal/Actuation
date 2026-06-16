from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from crud import get_student, get_exam, get_exams, get_ranking_for_exam
from database import get_db
from routers._helpers import build_exam_score_groups
from schemas import StudentOut, ExamOut, PublicStudentProfile
from schemas.ranking import RankingEntry

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/students/{student_id}", response_model=PublicStudentProfile)
async def get_public_student(student_id: int, db: AsyncSession = Depends(get_db)):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    scores = await build_exam_score_groups(db, student_id, None)
    return PublicStudentProfile(student=StudentOut.model_validate(student), scores=scores)


@router.get("/students/{student_id}/exams", response_model=list[ExamOut])
async def get_public_exams(
    student_id: int, category: str | None = None, db: AsyncSession = Depends(get_db)
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return await get_exams(db, category=category, grade=student.grade)


@router.get("/students/{student_id}/rankings", response_model=list[RankingEntry])
async def get_public_rankings(
    student_id: int, exam_id: int, db: AsyncSession = Depends(get_db)
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    rows = await get_ranking_for_exam(db, exam_id, grade=student.grade)
    return [
        RankingEntry(rank=r["rank"], student_id=r["student_id"], name=r["name"], total=r["total"])
        for r in rows
    ]
