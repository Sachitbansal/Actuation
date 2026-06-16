from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict
from .exam import ExamOut


class ScoreCreate(BaseModel):
    exam_id: int
    subject: Literal["PHYSICS", "CHEMISTRY", "MATHEMATICS", "BIOLOGY", "SCIENCE"]
    positive_marks: float
    negative_marks: float = 0.0


class SubjectEntry(BaseModel):
    subject: Literal["PHYSICS", "CHEMISTRY", "MATHEMATICS", "BIOLOGY", "SCIENCE"]
    positive_marks: float
    negative_marks: float = 0.0


class BulkScoreCreate(BaseModel):
    student_id: int
    subjects: list[SubjectEntry]


class ScoreUpdate(BaseModel):
    positive_marks: float | None = None
    negative_marks: float | None = None


class ScoreOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    exam_id: int
    subject: str
    positive_marks: float
    negative_marks: float
    net_marks: float
    updated_at: datetime


class SubjectScore(BaseModel):
    subject: str
    positive_marks: float
    negative_marks: float
    net_marks: float


class ExamScoreGroup(BaseModel):
    exam: ExamOut
    scores: list[SubjectScore]
    total_net: float


class StudentExamResult(BaseModel):
    student_id: int
    student_name: str
    scores: list[SubjectScore]
    total_net: float
