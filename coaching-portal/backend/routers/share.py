import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from crud import get_student_by_share_token
from database import get_db
from routers.admin import _build_exam_score_groups
from schemas import StudentOut
from schemas.score import ExamScoreGroup

router = APIRouter(prefix="/share", tags=["share"])


@router.get("/{token}", response_model=dict)
async def get_shared_profile(token: str, db: AsyncSession = Depends(get_db)):
    try:
        parsed = uuid.UUID(token)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid share token")
    student = await get_student_by_share_token(db, parsed)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    scores = await _build_exam_score_groups(db, student.id, None)
    return {
        "student": StudentOut.model_validate(student).model_dump(mode="json"),
        "scores": [g.model_dump(mode="json") for g in scores],
    }
