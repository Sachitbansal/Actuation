from datetime import date
from typing import Literal
from pydantic import BaseModel, ConfigDict, field_validator


ALL_SUBJECTS = "PHYSICS,CHEMISTRY,MATHEMATICS"


class ExamCreate(BaseModel):
    title: str
    exam_date: date
    category: Literal["CBSE", "JEE_MAIN", "JEE_ADV"]
    grade: int
    subjects: str = ALL_SUBJECTS

    @field_validator("grade")
    @classmethod
    def validate_grade(cls, v: int) -> int:
        if v not in range(8, 13):
            raise ValueError("Grade must be between 8 and 12")
        return v


class ExamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    exam_date: date
    category: str
    grade: int
    subjects: str
    created_by: int

    @property
    def subject_list(self) -> list[str]:
        return [s.strip() for s in self.subjects.split(",") if s.strip()]
