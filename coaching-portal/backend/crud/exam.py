from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from models import Exam, ExamSubject
from schemas.exam import ExamCreate


async def get_exam(db: AsyncSession, exam_id: int) -> Exam | None:
    result = await db.execute(
        select(Exam).options(selectinload(Exam.subjects)).where(Exam.id == exam_id)
    )
    return result.scalar_one_or_none()


async def get_exams(
    db: AsyncSession, category: str | None = None, grade: int | None = None
) -> list[Exam]:
    q = select(Exam).options(selectinload(Exam.subjects))
    if category:
        q = q.where(Exam.category == category)
    if grade is not None:
        q = q.where(Exam.grade == grade)
    result = await db.execute(q.order_by(Exam.exam_date.desc()))
    return list(result.scalars().all())


async def delete_exam(db: AsyncSession, exam: Exam) -> None:
    await db.delete(exam)
    await db.flush()


async def create_exam(db: AsyncSession, data: ExamCreate, created_by: int) -> Exam:
    exam = Exam(
        title=data.title,
        exam_date=data.exam_date,
        category=data.category,
        grade=data.grade,
        created_by=created_by,
    )
    exam.subjects = [
        ExamSubject(subject=s.subject, max_marks=s.max_marks) for s in data.subjects
    ]
    db.add(exam)
    await db.flush()
    await db.refresh(exam, attribute_names=["subjects"])
    return exam
