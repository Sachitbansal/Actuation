from datetime import date
from typing import Literal
from pydantic import BaseModel, ConfigDict, computed_field, field_validator, model_validator


SubjectLiteral = Literal["PHYSICS", "CHEMISTRY", "MATHEMATICS", "BIOLOGY", "SCIENCE"]

CATEGORY_SUBJECTS: dict[str, set[str]] = {
    "CBSE": {"MATHEMATICS", "SCIENCE"},
    "JEE_MAIN": {"PHYSICS", "CHEMISTRY", "MATHEMATICS"},
    "JEE_ADV": {"PHYSICS", "CHEMISTRY", "MATHEMATICS"},
    "NEET": {"PHYSICS", "CHEMISTRY", "BIOLOGY"},
}


class ExamSubjectIn(BaseModel):
    subject: SubjectLiteral
    max_marks: float | None = None


class ExamSubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    subject: str
    max_marks: float | None = None


class ExamCreate(BaseModel):
    title: str
    exam_date: date
    category: Literal["CBSE", "JEE_MAIN", "JEE_ADV", "NEET"]
    grade: int
    subjects: list[ExamSubjectIn]

    @field_validator("grade")
    @classmethod
    def validate_grade(cls, v: int) -> int:
        if v not in range(8, 14):
            raise ValueError("Grade must be between 8 and 13")
        return v

    @model_validator(mode="after")
    def validate_subjects(self) -> "ExamCreate":
        subjects = {s.subject for s in self.subjects}

        if self.category == "CBSE":
            if len(self.subjects) != 1 or not subjects.issubset({"MATHEMATICS", "SCIENCE"}):
                raise ValueError("CBSE exams need exactly one subject: MATHEMATICS or SCIENCE")
            for s in self.subjects:
                s.max_marks = None
        else:
            expected = CATEGORY_SUBJECTS[self.category]
            if subjects != expected:
                raise ValueError(f"{self.category} exams need subjects: {sorted(expected)}")
            for s in self.subjects:
                if s.max_marks is None:
                    raise ValueError(f"max_marks required for {s.subject}")

        return self


class ExamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    exam_date: date
    category: str
    grade: int
    subjects: list[ExamSubjectOut]
    created_by: int

    @computed_field
    @property
    def total_max_marks(self) -> float | None:
        marks = [s.max_marks for s in self.subjects if s.max_marks is not None]
        return sum(marks) if marks else None
