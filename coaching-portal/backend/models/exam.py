from datetime import date
from sqlalchemy import CheckConstraint, Date, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base


class Exam(Base):
    __tablename__ = "exams"
    __table_args__ = (CheckConstraint("grade BETWEEN 8 AND 13", name="ck_exams_grade"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    exam_date: Mapped[date] = mapped_column(Date, nullable=False)
    category: Mapped[str] = mapped_column(
        Enum("CBSE", "JEE_MAIN", "JEE_ADV", "NEET", name="category_enum"), nullable=False
    )
    grade: Mapped[int] = mapped_column(Integer, nullable=False)
    created_by: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)

    subjects: Mapped[list["ExamSubject"]] = relationship(
        "ExamSubject", back_populates="exam", cascade="all, delete-orphan"
    )
    scores: Mapped[list["StudentExamScore"]] = relationship("StudentExamScore", back_populates="exam")
