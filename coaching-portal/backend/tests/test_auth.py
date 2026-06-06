import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_admin_login_success(client: AsyncClient, admin_token: str):
    assert admin_token is not None
    assert len(admin_token) > 10


@pytest.mark.asyncio
async def test_admin_login_wrong_password(client: AsyncClient):
    resp = await client.post("/api/v1/auth/admin/login", json={"username": "testadmin", "password": "wrong"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_student_login_success(client: AsyncClient, student_token: dict):
    assert student_token["token"] is not None
    assert student_token["student_id"] is not None


@pytest.mark.asyncio
async def test_student_login_wrong_password(client: AsyncClient):
    resp = await client.post("/api/v1/auth/student/login", json={"username": "teststudent", "password": "wrong"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_admin_cannot_use_student_endpoint(client: AsyncClient, admin_token: str):
    resp = await client.get(
        "/api/v1/student/me",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_student_cannot_use_admin_endpoint(client: AsyncClient, student_token: dict):
    resp = await client.get(
        "/api/v1/admin/students",
        headers={"Authorization": f"Bearer {student_token['token']}"},
    )
    assert resp.status_code == 403
