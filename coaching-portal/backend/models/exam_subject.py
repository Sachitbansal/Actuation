from sqlalchemy import ForeignKey, Integer, Numeric, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base
from models.enums import SUBJECT_ENUM


class ExamSubject(Base):
    __tablename__ = "exam_subjects"
    __table_args__ = (UniqueConstraint("exam_id", "subject", name="uq_exam_subject"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    exam_id: Mapped[int] = mapped_column(Integer, ForeignKey("exams.id"), nullable=False)
    subject: Mapped[str] = mapped_column(SUBJECT_ENUM, nullable=False)
    max_marks: Mapped[float | None] = mapped_column(Numeric(7, 2), nullable=True)

    exam: Mapped["Exam"] = relationship("Exam", back_populates="subjects")
