from sqlalchemy.ext.asyncio import AsyncSession

from crud import get_exam, get_scores_for_student
from schemas.score import ExamScoreGroup, SubjectScore


async def build_exam_score_groups(
    db: AsyncSession, student_id: int, category: str | None
) -> list[ExamScoreGroup]:
    scores = await get_scores_for_student(db, student_id, category)
    exam_ids = list({s.exam_id for s in scores})
    groups: dict[int, dict] = {}
    for exam_id in exam_ids:
        exam = await get_exam(db, exam_id)
        if exam:
            groups[exam_id] = {"exam": exam, "scores": []}
    for score in scores:
        if score.exam_id in groups:
            groups[score.exam_id]["scores"].append(
                SubjectScore(
                    subject=score.subject,
                    positive_marks=float(score.positive_marks),
                    negative_marks=float(score.negative_marks),
                    net_marks=float(score.net_marks),
                )
            )
    result = []
    for exam_id, data in groups.items():
        total = sum(s.net_marks for s in data["scores"])
        result.append(ExamScoreGroup(exam=data["exam"], scores=data["scores"], total_net=total))
    result.sort(key=lambda g: g.exam.exam_date, reverse=True)
    return result


def aggregate_exam_scores(scores: list) -> dict:
    results: dict[int, dict] = {}
    for score in scores:
        if score.student_id not in results:
            results[score.student_id] = {"scores": []}
        results[score.student_id]["scores"].append(
            SubjectScore(
                subject=score.subject,
                positive_marks=float(score.positive_marks),
                negative_marks=float(score.negative_marks),
                net_marks=float(score.net_marks),
            )
        )
    return results
