from datetime import date, datetime, timezone
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from models import Student
from schemas.student import StudentCreate, StudentUpdate


async def get_student(db: AsyncSession, student_id: int) -> Student | None:
    result = await db.execute(
        select(Student)
        .options(selectinload(Student.teacher))
        .where(Student.id == student_id, Student.deleted_at.is_(None))
    )
    return result.scalar_one_or_none()


async def get_students(
    db: AsyncSession, grade: int | None = None, search: str | None = None
) -> list[Student]:
    q = select(Student).options(selectinload(Student.teacher)).where(Student.deleted_at.is_(None))
    if grade is not None:
        q = q.where(Student.grade == grade)
    if search:
        q = q.where(func.lower(Student.name).contains(search.lower()))
    result = await db.execute(q.order_by(Student.name))
    return list(result.scalars().all())


async def create_student(db: AsyncSession, data: StudentCreate) -> Student:
    student = Student(
        name=data.name,
        grade=data.grade,
        enrollment_date=data.enrollment_date or date.today(),
        teacher_id=data.teacher_id,
    )
    db.add(student)
    await db.flush()
    return student


async def update_student(db: AsyncSession, student: Student, data: StudentUpdate) -> Student:
    if data.name is not None:
        student.name = data.name
    if data.grade is not None:
        student.grade = data.grade
    if data.teacher_id is not None:
        student.teacher_id = data.teacher_id
    await db.flush()
    return student


async def soft_delete_student(db: AsyncSession, student: Student) -> None:
    student.deleted_at = datetime.now(timezone.utc)
    await db.flush()
