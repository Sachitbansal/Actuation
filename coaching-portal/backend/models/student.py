from datetime import date, datetime
from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base


class Student(Base):
    __tablename__ = "students"
    __table_args__ = (CheckConstraint("grade BETWEEN 8 AND 13", name="ck_students_grade"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    grade: Mapped[int] = mapped_column(Integer, nullable=False)
    enrollment_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.current_date())
    teacher_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    teacher: Mapped["Teacher | None"] = relationship("Teacher", back_populates="students")
    scores: Mapped[list["StudentExamScore"]] = relationship("StudentExamScore", back_populates="student")

    @property
    def teacher_name(self) -> str | None:
        return self.teacher.name if self.teacher else None
