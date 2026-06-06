from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from auth import verify_password
from crud import get_student, get_ranking_for_exam, get_exam, get_exams
from crud.user import get_user_by_student_id, update_user_password
from database import get_db
from dependencies import get_current_student
from routers.admin import _build_exam_score_groups
from schemas import StudentOut, ExamOut
from schemas.ranking import RankingEntry
from schemas.score import ExamScoreGroup


class ChangeOwnPasswordBody(BaseModel):
    current_password: str
    new_password: str

router = APIRouter(prefix="/student", tags=["student"])


@router.get("/exams", response_model=list[ExamOut])
async def list_exams_for_student(
    category: str | None = None,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_student),
):
    return await get_exams(db, category=category)


@router.get("/me", response_model=StudentOut)
async def get_my_profile(
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(get_current_student),
):
    student = await get_student(db, current["student_id"])
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.get("/me/scores", response_model=list[ExamScoreGroup])
async def get_my_scores(
    category: str | None = None,
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(get_current_student),
):
    return await _build_exam_score_groups(db, current["student_id"], category)


@router.put("/me/password", status_code=204)
async def change_my_password(
    body: ChangeOwnPasswordBody,
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(get_current_student),
):
    if not body.new_password or len(body.new_password) < 6:
        raise HTTPException(status_code=422, detail="New password must be at least 6 characters")
    user = await get_user_by_student_id(db, current["student_id"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await update_user_password(db, user, body.new_password)


@router.get("/rankings", response_model=list[RankingEntry])
async def get_my_grade_rankings(
    exam_id: int,
    db: AsyncSession = Depends(get_db),
    current: dict = Depends(get_current_student),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    grade = current.get("grade")
    rows = await get_ranking_for_exam(db, exam_id, grade=grade)
    return [RankingEntry(rank=r["rank"], student_id=r["student_id"], name=r["name"], total=r["total"]) for r in rows]
