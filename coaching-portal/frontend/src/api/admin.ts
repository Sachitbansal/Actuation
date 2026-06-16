import client from './client'
import type { Student, Exam, ExamScoreGroup, RankingEntryAdmin, StudentExamResult, ExamSubjectInfo } from '../types'

export const getStudents = (grade?: number, search?: string) =>
  client.get<Student[]>('/admin/students', {
    params: { ...(grade ? { grade } : {}), ...(search ? { search } : {}) },
  }).then((r) => r.data)

export const getStudent = (id: number) =>
  client.get<Student>(`/admin/students/${id}`).then((r) => r.data)

export const createStudent = (data: {
  name: string; grade: number; enrollment_date?: string; teacher_id?: number | null
}) => client.post<Student>('/admin/students', data).then((r) => r.data)

export const updateStudent = (id: number, data: { name?: string; grade?: number; teacher_id?: number | null }) =>
  client.patch<Student>(`/admin/students/${id}`, data).then((r) => r.data)

export const deleteStudent = (id: number) =>
  client.delete(`/admin/students/${id}`)

export const getStudentScores = (id: number, category?: string) =>
  client.get<ExamScoreGroup[]>(`/admin/students/${id}/scores`, {
    params: category ? { category } : {},
  }).then((r) => r.data)

export const getExams = (category?: string, grade?: number) =>
  client.get<Exam[]>('/admin/exams', {
    params: { ...(category ? { category } : {}), ...(grade ? { grade } : {}) },
  }).then((r) => r.data)

export const getExam = (id: number) =>
  client.get<Exam>(`/admin/exams/${id}`).then((r) => r.data)

export const createExam = (data: {
  title: string; exam_date: string; category: string; grade: number; subjects: ExamSubjectInfo[]
}) => client.post<Exam>('/admin/exams', data).then((r) => r.data)

export const getExamResults = (examId: number) =>
  client.get<StudentExamResult[]>(`/admin/exams/${examId}/results`).then((r) => r.data)

export const addExamScoresBulk = (
  examId: number,
  data: {
    student_id: number
    subjects: { subject: string; positive_marks: number; negative_marks: number }[]
  }
) => client.post(`/admin/exams/${examId}/scores`, data).then((r) => r.data)

export const deleteExam = (examId: number) =>
  client.delete(`/admin/exams/${examId}`)

export const deleteStudentScores = (examId: number, studentId: number) =>
  client.delete(`/admin/exams/${examId}/scores/${studentId}`)

export const getAdminRankings = (examId: number, grade?: number) =>
  client.get<RankingEntryAdmin[]>('/admin/rankings', {
    params: { exam_id: examId, ...(grade ? { grade } : {}) },
  }).then((r) => r.data)
