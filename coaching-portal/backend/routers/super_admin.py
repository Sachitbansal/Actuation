from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from crud import get_teachers, get_teacher, create_teacher, delete_teacher
from database import get_db
from dependencies import get_current_super_admin
from schemas import TeacherCreate, TeacherOut

router = APIRouter(prefix="/super-admin", tags=["super-admin"])


@router.get("/teachers", response_model=list[TeacherOut])
async def list_teachers(
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_super_admin),
):
    return await get_teachers(db)


@router.post("/teachers", response_model=TeacherOut, status_code=status.HTTP_201_CREATED)
async def add_teacher(
    body: TeacherCreate,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_super_admin),
):
    return await create_teacher(db, body)


@router.delete("/teachers/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_teacher(
    teacher_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_super_admin),
):
    teacher = await get_teacher(db, teacher_id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    await delete_teacher(db, teacher)
