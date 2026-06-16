from sqlalchemy import Enum

SUBJECT_ENUM = Enum(
    "PHYSICS", "CHEMISTRY", "MATHEMATICS", "BIOLOGY", "SCIENCE", name="subject_enum"
)
