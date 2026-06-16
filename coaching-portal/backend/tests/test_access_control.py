import uuid
import pytest
from datetime import date
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from models import Student, Exam, ExamSubject, StudentExamScore
from crud.user import create_user


@pytest.mark.asyncio
async def test_public_student_profile_found(client: AsyncClient):
    async with TestSessionLocal() as session:
        student = Student(name="Public Student", grade=9, enrollment_date=date.today())
        session.add(student)
        await session.commit()
        student_id = student.id

    resp = await client.get(f"/api/v1/public/students/{student_id}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["student"]["name"] == "Public Student"
    assert data["student"]["id"] == student_id


@pytest.mark.asyncio
async def test_public_student_profile_not_found(client: AsyncClient):
    resp = await client.get("/api/v1/public/students/999999")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_public_ranking_no_subject_breakdown(client: AsyncClient):
    async with TestSessionLocal() as session:
        student = Student(name="Rank Student", grade=11, enrollment_date=date.today())
        session.add(student)
        await session.flush()

        admin_user = await create_user(session, f"admin_{uuid.uuid4().hex[:8]}", "pass", "admin")
        await session.flush()

        exam = Exam(title="Rank Test", exam_date=date.today(), category="CBSE", grade=11, created_by=admin_user.id)
        exam.subjects = [ExamSubject(subject="MATHEMATICS", max_marks=None)]
        session.add(exam)
        await session.flush()

        score = StudentExamScore(
            student_id=student.id,
            exam_id=exam.id,
            subject="MATHEMATICS",
            positive_marks=80,
            negative_marks=5,
            net_marks=75,
        )
        session.add(score)
        await session.commit()
        student_id = student.id
        exam_id = exam.id

    resp = await client.get(f"/api/v1/public/students/{student_id}/rankings?exam_id={exam_id}")
    assert resp.status_code == 200
    entries = resp.json()
    assert len(entries) > 0
    entry = entries[0]
    assert "subjects" not in entry
    assert "total" in entry
    assert "rank" in entry
