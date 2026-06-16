import os
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from models import StudentExamScore, Student, Exam
from schemas.score import ScoreCreate

_USE_COMPUTED = not os.getenv("DATABASE_URL", "").startswith("sqlite")


async def get_scores_for_student(
    db: AsyncSession, student_id: int, category: str | None = None
) -> list[StudentExamScore]:
    q = (
        select(StudentExamScore)
        .join(Exam, StudentExamScore.exam_id == Exam.id)
        .where(StudentExamScore.student_id == student_id)
    )
    if category:
        q = q.where(Exam.category == category)
    result = await db.execute(q.order_by(Exam.exam_date.desc()))
    return list(result.scalars().all())


async def get_scores_for_exam(
    db: AsyncSession, exam_id: int, student_id: int | None = None
) -> list[StudentExamScore]:
    q = select(StudentExamScore).where(StudentExamScore.exam_id == exam_id)
    if student_id is not None:
        q = q.where(StudentExamScore.student_id == student_id)
    result = await db.execute(q)
    return list(result.scalars().all())


def _make_score(student_id: int, data: ScoreCreate) -> StudentExamScore:
    net = float(data.positive_marks) - float(data.negative_marks)
    kwargs = dict(
        student_id=student_id,
        exam_id=data.exam_id,
        subject=data.subject,
        positive_marks=data.positive_marks,
        negative_marks=data.negative_marks,
    )
    if not _USE_COMPUTED:
        kwargs["net_marks"] = net
    return StudentExamScore(**kwargs)


async def upsert_score(db: AsyncSession, student_id: int, data: ScoreCreate) -> StudentExamScore:
    result = await db.execute(
        select(StudentExamScore).where(
            StudentExamScore.student_id == student_id,
            StudentExamScore.exam_id == data.exam_id,
            StudentExamScore.subject == data.subject,
        )
    )
    score = result.scalar_one_or_none()
    if score:
        score.positive_marks = data.positive_marks
        score.negative_marks = data.negative_marks
        if not _USE_COMPUTED:
            score.net_marks = float(data.positive_marks) - float(data.negative_marks)
    else:
        score = _make_score(student_id, data)
        db.add(score)
    await db.flush()
    return score


async def delete_scores_for_exam(db: AsyncSession, exam_id: int) -> int:
    rows = await get_scores_for_exam(db, exam_id)
    for row in rows:
        await db.delete(row)
    await db.flush()
    return len(rows)


async def delete_student_scores_for_exam(db: AsyncSession, exam_id: int, student_id: int) -> int:
    rows = await get_scores_for_exam(db, exam_id, student_id=student_id)
    for row in rows:
        await db.delete(row)
    await db.flush()
    return len(rows)


async def get_ranking_for_exam(
    db: AsyncSession, exam_id: int, grade: int | None = None
) -> list[dict]:
    q = (
        select(
            Student.id.label("student_id"),
            Student.name,
            StudentExamScore.subject,
            StudentExamScore.net_marks,
        )
        .join(StudentExamScore, Student.id == StudentExamScore.student_id)
        .where(StudentExamScore.exam_id == exam_id, Student.deleted_at.is_(None))
    )
    if grade is not None:
        q = q.where(Student.grade == grade)
    result = await db.execute(q)
    rows = result.mappings().all()

    students: dict[int, dict] = {}
    for row in rows:
        sid = row["student_id"]
        entry = students.setdefault(
            sid, {"student_id": sid, "name": row["name"], "total": 0.0, "subjects": {}}
        )
        net = float(row["net_marks"] or 0)
        entry["total"] += net
        entry["subjects"][row["subject"]] = entry["subjects"].get(row["subject"], 0.0) + net

    ranked = sorted(students.values(), key=lambda e: e["total"], reverse=True)
    for i, entry in enumerate(ranked, start=1):
        entry["rank"] = i
    return ranked
