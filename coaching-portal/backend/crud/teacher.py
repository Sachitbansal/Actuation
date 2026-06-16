from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models import Teacher
from schemas.teacher import TeacherCreate


async def get_teachers(db: AsyncSession) -> list[Teacher]:
    result = await db.execute(select(Teacher).order_by(Teacher.name))
    return list(result.scalars().all())


async def get_teacher(db: AsyncSession, teacher_id: int) -> Teacher | None:
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    return result.scalar_one_or_none()


async def create_teacher(db: AsyncSession, data: TeacherCreate) -> Teacher:
    teacher = Teacher(name=data.name, subject=data.subject)
    db.add(teacher)
    await db.flush()
    return teacher


async def delete_teacher(db: AsyncSession, teacher: Teacher) -> None:
    await db.delete(teacher)
    await db.flush()
