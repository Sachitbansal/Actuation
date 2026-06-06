import os
from datetime import datetime
from sqlalchemy import Computed, DateTime, Enum, ForeignKey, Integer, Numeric, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base

# SQLite (used in tests) doesn't support persisted computed columns.
# We detect the DB dialect and use a plain column + property for SQLite.
_USE_COMPUTED = not os.getenv("DATABASE_URL", "").startswith("sqlite")


def _net_col():
    if _USE_COMPUTED:
        return mapped_column(
            Numeric(7, 2),
            Computed("positive_marks - negative_marks", persisted=True),
            nullable=False,
        )
    return mapped_column(Numeric(7, 2), nullable=False, default=0)


class StudentExamScore(Base):
    __tablename__ = "student_exam_scores"
    __table_args__ = (
        UniqueConstraint("student_id", "exam_id", "subject", name="uq_student_exam_subject"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(Integer, ForeignKey("students.id"), nullable=False)
    exam_id: Mapped[int] = mapped_column(Integer, ForeignKey("exams.id"), nullable=False)
    subject: Mapped[str] = mapped_column(
        Enum("PHYSICS", "CHEMISTRY", "MATHEMATICS", name="subject_enum"), nullable=False
    )
    positive_marks: Mapped[float] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    negative_marks: Mapped[float] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    net_marks: Mapped[float] = _net_col()
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    student: Mapped["Student"] = relationship("Student", back_populates="scores")
    exam: Mapped["Exam"] = relationship("Exam", back_populates="scores")
