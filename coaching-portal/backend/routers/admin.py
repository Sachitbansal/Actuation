from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from crud import (
    get_student, get_students, create_student, update_student, soft_delete_student,
    get_exam, get_exams, create_exam, delete_exam,
    upsert_score, get_ranking_for_exam,
    delete_scores_for_exam, delete_student_scores_for_exam,
)
from crud.score import get_scores_for_exam
from database import get_db
from dependencies import get_current_admin, get_current_super_admin
from routers._helpers import build_exam_score_groups, aggregate_exam_scores
from schemas import StudentCreate, StudentUpdate, StudentOut, ExamCreate, ExamOut
from schemas.score import ScoreCreate, BulkScoreCreate, ExamScoreGroup, StudentExamResult
from schemas.ranking import RankingEntryAdmin

router = APIRouter(prefix="/admin", tags=["admin"])


# ── Students (read-only for admin, full access for super_admin) ──────────────

@router.get("/students", response_model=list[StudentOut])
async def list_students(
    grade: int | None = None,
    search: str | None = None,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    return await get_students(db, grade=grade, search=search)


@router.post("/students", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
async def add_student(
    body: StudentCreate,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_super_admin),
):
    return await create_student(db, body)


@router.get("/students/{student_id}", response_model=StudentOut)
async def get_student_detail(
    student_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.patch("/students/{student_id}", response_model=StudentOut)
async def update_student_detail(
    student_id: int,
    body: StudentUpdate,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_super_admin),
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return await update_student(db, student, body)


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_super_admin),
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    await soft_delete_student(db, student)


@router.get("/students/{student_id}/scores", response_model=list[ExamScoreGroup])
async def get_student_scores(
    student_id: int,
    category: str | None = None,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return await build_exam_score_groups(db, student_id, category)


# ── Exams ────────────────────────────────────────────────────────────────────

@router.get("/exams", response_model=list[ExamOut])
async def list_exams(
    category: str | None = None,
    grade: int | None = None,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    return await get_exams(db, category=category, grade=grade)


@router.post("/exams", response_model=ExamOut, status_code=status.HTTP_201_CREATED)
async def create_new_exam(
    body: ExamCreate,
    db: AsyncSession = Depends(get_db),
    admin: dict = Depends(get_current_admin),
):
    exam = await create_exam(db, body, created_by=admin["user_id"])
    return exam


@router.delete("/exams/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam_endpoint(
    exam_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    await delete_scores_for_exam(db, exam_id)
    await delete_exam(db, exam)


@router.delete("/exams/{exam_id}/scores/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student_scores(
    exam_id: int,
    student_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    deleted = await delete_student_scores_for_exam(db, exam_id, student_id)
    if deleted == 0:
        raise HTTPException(status_code=404, detail="No scores found for this student in this exam")


@router.get("/exams/{exam_id}", response_model=ExamOut)
async def get_exam_detail(
    exam_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return exam


@router.get("/exams/{exam_id}/results", response_model=list[StudentExamResult])
async def get_exam_results(
    exam_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    scores = await get_scores_for_exam(db, exam_id)
    results = aggregate_exam_scores(scores)
    student_ids = list(results.keys())
    students = {}
    for sid in student_ids:
        s = await get_student(db, sid)
        if s:
            students[sid] = s.name
    return [
        StudentExamResult(
            student_id=sid,
            student_name=students.get(sid, "Unknown"),
            scores=data["scores"],
            total_net=sum(s.net_marks for s in data["scores"]),
        )
        for sid, data in results.items()
        if sid in students
    ]


@router.post("/exams/{exam_id}/scores", response_model=dict)
async def add_exam_scores_bulk(
    exam_id: int,
    body: BulkScoreCreate,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    student = await get_student(db, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if student.grade != exam.grade:
        raise HTTPException(status_code=400, detail="Student grade doesn't match exam grade")

    max_marks_by_subject = {s.subject: s.max_marks for s in exam.subjects}
    for entry in body.subjects:
        max_marks = max_marks_by_subject.get(entry.subject)
        if max_marks is not None and entry.positive_marks > float(max_marks):
            raise HTTPException(
                status_code=422,
                detail=f"{entry.subject.capitalize()}: positive marks cannot exceed {max_marks}",
            )

    saved = []
    for entry in body.subjects:
        score = await upsert_score(
            db, body.student_id,
            ScoreCreate(
                exam_id=exam_id,
                subject=entry.subject,
                positive_marks=entry.positive_marks,
                negative_marks=entry.negative_marks,
            )
        )
        saved.append({"subject": entry.subject, "net_marks": float(score.net_marks)})
    return {"saved": saved}


# ── Rankings ─────────────────────────────────────────────────────────────────

@router.get("/rankings", response_model=list[RankingEntryAdmin])
async def get_rankings(
    exam_id: int,
    grade: int | None = None,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    exam = await get_exam(db, exam_id)
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    rows = await get_ranking_for_exam(db, exam_id, grade=grade)
    return [RankingEntryAdmin(**r) for r in rows]
