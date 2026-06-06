"""add grade and subjects to exams

Revision ID: 6cff4833b0bb
Revises: c6021b10d2d5
Create Date: 2026-06-06 13:48:07.949594

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '6cff4833b0bb'
down_revision: Union[str, None] = 'c6021b10d2d5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('exams', sa.Column('grade', sa.Integer(), nullable=False, server_default='11'))
    op.add_column('exams', sa.Column(
        'subjects', sa.String(length=100), nullable=False,
        server_default='PHYSICS,CHEMISTRY,MATHEMATICS'
    ))
    # remove server defaults after backfill (postgres only, sqlite ignores)
    op.alter_column('exams', 'grade', server_default=None)
    op.alter_column('exams', 'subjects', server_default=None)


def downgrade() -> None:
    op.drop_column('exams', 'subjects')
    op.drop_column('exams', 'grade')
