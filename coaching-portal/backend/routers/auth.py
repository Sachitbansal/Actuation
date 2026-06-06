from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from auth import verify_password, create_access_token
from crud import get_user_by_username, get_student
from database import get_db
from schemas import LoginRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/admin/login", response_model=TokenResponse)
async def admin_login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await get_user_by_username(db, body.username)
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not an admin account")
    token = create_access_token({"sub": str(user.id), "role": "admin", "user_id": user.id})
    return TokenResponse(access_token=token, role="admin")


@router.post("/student/login", response_model=TokenResponse)
async def student_login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await get_user_by_username(db, body.username)
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if user.role != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a student account")
    grade = None
    if user.student_id:
        student = await get_student(db, user.student_id)
        if student:
            grade = student.grade
    token = create_access_token({
        "sub": str(user.id),
        "role": "student",
        "user_id": user.id,
        "student_id": user.student_id,
        "grade": grade,
    })
    return TokenResponse(access_token=token, role="student", student_id=user.student_id)
