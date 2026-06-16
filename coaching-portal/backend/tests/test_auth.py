import uuid
import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from crud.user import create_user


@pytest.mark.asyncio
async def test_admin_login_success(client: AsyncClient, admin_token: str):
    assert admin_token is not None
    assert len(admin_token) > 10


@pytest.mark.asyncio
async def test_super_admin_login_success(client: AsyncClient, super_admin_token: str):
    assert super_admin_token is not None
    assert len(super_admin_token) > 10


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    username = f"admin_{uuid.uuid4().hex[:8]}"
    async with TestSessionLocal() as session:
        await create_user(session, username, "rightpass", "admin")
        await session.commit()

    resp = await client.post("/api/v1/auth/login", json={"username": username, "password": "wrong"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_login_unknown_user(client: AsyncClient):
    resp = await client.post("/api/v1/auth/login", json={"username": "nobody", "password": "wrong"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_admin_can_read_students(client: AsyncClient, admin_token: str):
    resp = await client.get(
        "/api/v1/admin/students",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_admin_cannot_create_student(client: AsyncClient, admin_token: str):
    resp = await client.post(
        "/api/v1/admin/students",
        json={"name": "New Student", "grade": 10},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_super_admin_can_create_update_delete_student(client: AsyncClient, super_admin_token: str):
    headers = {"Authorization": f"Bearer {super_admin_token}"}

    resp = await client.post(
        "/api/v1/admin/students",
        json={"name": "New Student", "grade": 10},
        headers=headers,
    )
    assert resp.status_code == 201
    student_id = resp.json()["id"]

    resp = await client.patch(
        f"/api/v1/admin/students/{student_id}",
        json={"name": "Updated Student"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "Updated Student"

    resp = await client.delete(f"/api/v1/admin/students/{student_id}", headers=headers)
    assert resp.status_code == 204


@pytest.mark.asyncio
async def test_admin_cannot_access_teacher_management(client: AsyncClient, admin_token: str):
    resp = await client.get(
        "/api/v1/super-admin/teachers",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_super_admin_can_manage_teachers(client: AsyncClient, super_admin_token: str):
    headers = {"Authorization": f"Bearer {super_admin_token}"}

    resp = await client.post(
        "/api/v1/super-admin/teachers",
        json={"name": "Teacher One", "subject": "Physics"},
        headers=headers,
    )
    assert resp.status_code == 201
    teacher_id = resp.json()["id"]

    resp = await client.get("/api/v1/super-admin/teachers", headers=headers)
    assert resp.status_code == 200
    assert any(t["id"] == teacher_id for t in resp.json())

    resp = await client.delete(f"/api/v1/super-admin/teachers/{teacher_id}", headers=headers)
    assert resp.status_code == 204
