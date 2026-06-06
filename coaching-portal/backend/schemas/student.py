import uuid
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict


class StudentCreate(BaseModel):
    name: str
    grade: int
    enrollment_date: date | None = None
    username: str
    password: str


class StudentUpdate(BaseModel):
    name: str | None = None
    grade: int | None = None


class StudentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    grade: int
    enrollment_date: date
    share_token: uuid.UUID


class StudentDetail(StudentOut):
    pass
