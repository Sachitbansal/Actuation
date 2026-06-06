import uuid
import pytest
from datetime import date
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import TestSessionLocal
from models import Student, Exam, StudentExamScore, User
from crud.user import create_user


@pytest.mark.asyncio
async def test_student_cannot_access_other_student(
    client: AsyncClient, student_token: dict
):
    async with TestSessionLocal() as session:
        other = Student(name="Other Student", grade=10, enrollment_date=date.today(), share_token=uuid.uuid4())
        session.add(other)
        await session.flush()
        await create_user(session, f"other_{uuid.uuid4().hex[:8]}", "pass123", "student", other.id)
        await session.commit()
        other_id = other.id

    resp = await client.get(
        f"/api/v1/admin/students/{other_id}",
        headers={"Authorization": f"Bearer {student_token['token']}"},
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_share_token_resolves_correct_student(client: AsyncClient):
    token = uuid.uuid4()
    async with TestSessionLocal() as session:
        student = Student(name="Share Student", grade=9, enrollment_date=date.today(), share_token=token)
        session.add(student)
        await session.commit()

    resp = await client.get(f"/api/v1/share/{token}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["student"]["name"] == "Share Student"


@pytest.mark.asyncio
async def test_share_token_invalid_returns_400(client: AsyncClient):
    resp = await client.get("/api/v1/share/not-a-uuid")
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_share_token_nonexistent_returns_404(client: AsyncClient):
    resp = await client.get(f"/api/v1/share/{uuid.uuid4()}")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_ranking_no_subject_breakdown_for_student(
    client: AsyncClient, student_token: dict
):
    async with TestSessionLocal() as session:
        admin_user = await create_user(session, f"admin_{uuid.uuid4().hex[:8]}", "pass", "admin")
        await session.flush()
        exam = Exam(title="Rank Test", exam_date=date.today(), category="CBSE", grade=11, subjects="PHYSICS,CHEMISTRY,MATHEMATICS", created_by=admin_user.id)
        session.add(exam)
        await session.flush()
        score = StudentExamScore(
            student_id=student_token["student_id"],
            exam_id=exam.id,
            subject="PHYSICS",
            positive_marks=80,
            negative_marks=5,
            net_marks=75,
        )
        session.add(score)
        await session.commit()
        exam_id = exam.id

    resp = await client.get(
        f"/api/v1/student/rankings?exam_id={exam_id}",
        headers={"Authorization": f"Bearer {student_token['token']}"},
    )
    assert resp.status_code == 200
    entries = resp.json()
    assert len(entries) > 0
    entry = entries[0]
    assert "physics" not in entry
    assert "chemistry" not in entry
    assert "mathematics" not in entry
    assert "total" in entry
    assert "rank" in entry
