import client from './client'
import type { PublicStudentProfile, RankingEntry, Exam } from '../types'

export const getPublicStudent = (id: number) =>
  client.get<PublicStudentProfile>(`/public/students/${id}`).then((r) => r.data)

export const getPublicExams = (id: number, category?: string) =>
  client.get<Exam[]>(`/public/students/${id}/exams`, {
    params: category ? { category } : {},
  }).then((r) => r.data)

export const getPublicRankings = (id: number, examId: number) =>
  client.get<RankingEntry[]>(`/public/students/${id}/rankings`, {
    params: { exam_id: examId },
  }).then((r) => r.data)
