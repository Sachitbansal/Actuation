from pydantic import BaseModel


class RankingEntry(BaseModel):
    rank: int
    student_id: int
    name: str
    total: float


class RankingEntryAdmin(RankingEntry):
    physics: float
    chemistry: float
    mathematics: float
