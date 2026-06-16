from datetime import date
from pydantic import BaseModel, ConfigDict, field_validator
from .score import ExamScoreGroup


class StudentCreate(BaseModel):
    name: str
    grade: int
    enrollment_date: date | None = None
    teacher_id: int | None = None

    @field_validator("grade")
    @classmethod
    def validate_grade(cls, v: int) -> int:
        if v not in range(8, 14):
            raise ValueError("Grade must be between 8 and 13")
        return v


class StudentUpdate(BaseModel):
    name: str | None = None
    grade: int | None = None
    teacher_id: int | None = None


class StudentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    grade: int
    enrollment_date: date
    teacher_id: int | None = None
    teacher_name: str | None = None


class StudentDetail(StudentOut):
    pass


class PublicStudentProfile(BaseModel):
    student: StudentOut
    scores: list[ExamScoreGroup]
