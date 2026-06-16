"""initial schema

Revision ID: a1b2c3d4e5f6
Revises:
Create Date: 2026-06-16 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


subject_enum = postgresql.ENUM(
    'PHYSICS', 'CHEMISTRY', 'MATHEMATICS', 'BIOLOGY', 'SCIENCE',
    name='subject_enum', create_type=False,
)


def upgrade() -> None:
    bind = op.get_bind()
    subject_enum.create(bind, checkfirst=True)

    op.create_table('teachers',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('name', sa.String(length=255), nullable=False),
    sa.Column('subject', sa.String(length=100), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    )

    op.create_table('students',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('name', sa.String(length=255), nullable=False),
    sa.Column('grade', sa.Integer(), nullable=False),
    sa.Column('enrollment_date', sa.Date(), server_default=sa.text('(CURRENT_DATE)'), nullable=False),
    sa.Column('teacher_id', sa.Integer(), nullable=True),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.CheckConstraint('grade BETWEEN 8 AND 13', name='ck_students_grade'),
    sa.ForeignKeyConstraint(['teacher_id'], ['teachers.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id'),
    )

    op.create_table('users',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('username', sa.String(length=100), nullable=False),
    sa.Column('password_hash', sa.String(length=255), nullable=False),
    sa.Column('role', sa.Enum('super_admin', 'admin', name='role_enum'), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('username'),
    )

    op.create_table('exams',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('exam_date', sa.Date(), nullable=False),
    sa.Column('category', sa.Enum('CBSE', 'JEE_MAIN', 'JEE_ADV', 'NEET', name='category_enum'), nullable=False),
    sa.Column('grade', sa.Integer(), nullable=False),
    sa.Column('created_by', sa.Integer(), nullable=False),
    sa.CheckConstraint('grade BETWEEN 8 AND 13', name='ck_exams_grade'),
    sa.ForeignKeyConstraint(['created_by'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id'),
    )

    op.create_table('exam_subjects',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('exam_id', sa.Integer(), nullable=False),
    sa.Column('subject', subject_enum, nullable=False),
    sa.Column('max_marks', sa.Numeric(precision=7, scale=2), nullable=True),
    sa.ForeignKeyConstraint(['exam_id'], ['exams.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('exam_id', 'subject', name='uq_exam_subject'),
    )

    op.create_table('student_exam_scores',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('student_id', sa.Integer(), nullable=False),
    sa.Column('exam_id', sa.Integer(), nullable=False),
    sa.Column('subject', subject_enum, nullable=False),
    sa.Column('positive_marks', sa.Numeric(precision=7, scale=2), nullable=False),
    sa.Column('negative_marks', sa.Numeric(precision=7, scale=2), nullable=False),
    sa.Column('net_marks', sa.Numeric(precision=7, scale=2), sa.Computed('positive_marks - negative_marks', persisted=True), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
    sa.ForeignKeyConstraint(['exam_id'], ['exams.id'], ),
    sa.ForeignKeyConstraint(['student_id'], ['students.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('student_id', 'exam_id', 'subject', name='uq_student_exam_subject'),
    )


def downgrade() -> None:
    op.drop_table('student_exam_scores')
    op.drop_table('exam_subjects')
    op.drop_table('exams')
    op.drop_table('users')
    op.drop_table('students')
    op.drop_table('teachers')

    bind = op.get_bind()
    subject_enum.drop(bind, checkfirst=True)
