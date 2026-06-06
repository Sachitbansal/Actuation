import client from './client'
import type { Student, Exam, ExamScoreGroup, RankingEntry } from '../types'

export const getMyProfile = () =>
  client.get<Student>('/student/me').then((r) => r.data)

export const getMyScores = (category?: string) =>
  client.get<ExamScoreGroup[]>('/student/me/scores', {
    params: category ? { category } : {},
  }).then((r) => r.data)

export const getStudentExams = (category?: string) =>
  client.get<Exam[]>('/student/exams', { params: category ? { category } : {} }).then((r) => r.data)

export const getStudentRankings = (examId: number) =>
  client.get<RankingEntry[]>('/student/rankings', { params: { exam_id: examId } }).then((r) => r.data)

export const changeMyPassword = (currentPassword: string, newPassword: string) =>
  client.put('/student/me/password', { current_password: currentPassword, new_password: newPassword })
