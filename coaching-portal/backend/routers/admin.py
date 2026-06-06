from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from pydantic import BaseModel

from crud import (
    get_student, get_students, create_student, update_student, soft_delete_student,
    get_exam, get_exams, create_exam, delete_exam,
    get_scores_for_student, upsert_score, get_ranking_for_exam,
    delete_scores_for_exam, delete_student_scores_for_exam,
)
from crud.score import get_scores_for_exam
from crud.user import get_user_by_student_id, update_user_password
from database import get_db
from dependencies import get_current_admin
from models import Student, StudentExamScore
from schemas import StudentCreate, StudentUpdate, StudentOut, ExamCreate, ExamOut
from schemas.score import ScoreCreate, BulkScoreCreate, ExamScoreGroup, SubjectScore, StudentExamResult
from schemas.ranking import RankingEntryAdmin


class ChangePasswordBody(BaseModel):
    new_password: str

router = APIRouter(prefix="/admin", tags=["admin"])


# ── Students ────────────────────────────────────────────────────────────────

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
    _: dict = Depends(get_current_admin),
):
    from crud.user import get_user_by_username, create_user
    existing = await get_user_by_username(db, body.username)
    if existing:
        raise HTTPException(status_code=400, detail="Username already taken")
    student = await create_student(db, body)
    await create_user(db, body.username, body.password, "student", student.id)
    return student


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
    _: dict = Depends(get_current_admin),
):
    student = await get_student(db, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return await update_student(db, student, body)


@router.put("/students/{student_id}/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_student_password(
    student_id: int,
    body: ChangePasswordBody,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    if not body.new_password or len(body.new_password) < 6:
        raise HTTPException(status_code=422, detail="Password must be at least 6 characters")
    user = await get_user_by_student_id(db, student_id)
    if not user:
        raise HTTPException(status_code=404, detail="No login account found for this student")
    await update_user_password(db, user, body.new_password)


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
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
    return await _build_exam_score_groups(db, student_id, category)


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
    results = _aggregate_exam_scores(scores)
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

    if exam.category == "JEE_MAIN":
        for entry in body.subjects:
            if entry.positive_marks > 100:
                raise HTTPException(
                    status_code=422,
                    detail=f"{entry.subject.capitalize()}: positive marks cannot exceed 100 for JEE Main",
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


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _build_exam_score_groups(
    db: AsyncSession, student_id: int, category: str | None
) -> list[ExamScoreGroup]:
    scores = await get_scores_for_student(db, student_id, category)
    exam_ids = list({s.exam_id for s in scores})
    groups: dict[int, dict] = {}
    for exam_id in exam_ids:
        exam = await get_exam(db, exam_id)
        if exam:
            groups[exam_id] = {"exam": exam, "scores": []}
    for score in scores:
        if score.exam_id in groups:
            groups[score.exam_id]["scores"].append(
                SubjectScore(
                    subject=score.subject,
                    positive_marks=float(score.positive_marks),
                    negative_marks=float(score.negative_marks),
                    net_marks=float(score.net_marks),
                )
            )
    result = []
    for exam_id, data in groups.items():
        total = sum(s.net_marks for s in data["scores"])
        result.append(ExamScoreGroup(exam=data["exam"], scores=data["scores"], total_net=total))
    result.sort(key=lambda g: g.exam.exam_date, reverse=True)
    return result


def _aggregate_exam_scores(scores: list) -> dict:
    results: dict[int, dict] = {}
    for score in scores:
        if score.student_id not in results:
            results[score.student_id] = {"scores": []}
        results[score.student_id]["scores"].append(
            SubjectScore(
                subject=score.subject,
                positive_marks=float(score.positive_marks),
                negative_marks=float(score.negative_marks),
                net_marks=float(score.net_marks),
            )
        )
    return results
