import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as adminApi from '../api/admin'

export const useStudents = (grade?: number, search?: string) =>
  useQuery({ queryKey: ['students', grade, search], queryFn: () => adminApi.getStudents(grade, search) })

export const useStudent = (id: number) =>
  useQuery({ queryKey: ['student', id], queryFn: () => adminApi.getStudent(id) })

export const useStudentScores = (id: number, category?: string) =>
  useQuery({ queryKey: ['studentScores', id, category], queryFn: () => adminApi.getStudentScores(id, category) })

export const useExams = (category?: string, grade?: number) =>
  useQuery({ queryKey: ['exams', category, grade], queryFn: () => adminApi.getExams(category, grade) })

export const useExam = (id: number) =>
  useQuery({ queryKey: ['exam', id], queryFn: () => adminApi.getExam(id), enabled: !!id })

export const useExamResults = (examId: number) =>
  useQuery({
    queryKey: ['examResults', examId],
    queryFn: () => adminApi.getExamResults(examId),
    enabled: !!examId,
  })

export const useAdminRankings = (examId: number, grade?: number) =>
  useQuery({
    queryKey: ['adminRankings', examId, grade],
    queryFn: () => adminApi.getAdminRankings(examId, grade),
    enabled: !!examId,
  })

export const useCreateStudent = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: adminApi.createStudent,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  })
}

export const useUpdateStudent = (id: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name?: string; grade?: number; teacher_id?: number | null }) => adminApi.updateStudent(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['students'] })
      qc.invalidateQueries({ queryKey: ['student', id] })
    },
  })
}

export const useDeleteStudent = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: adminApi.deleteStudent,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  })
}

export const useCreateExam = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: adminApi.createExam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams'] }),
  })
}

export const useDeleteExam = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: adminApi.deleteExam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams'] }),
  })
}

export const useDeleteStudentScores = (examId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (studentId: number) => adminApi.deleteStudentScores(examId, studentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['examResults', examId] })
      qc.invalidateQueries({ queryKey: ['studentScores'] })
    },
  })
}

export const useAddExamScoresBulk = (examId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      student_id: number
      subjects: { subject: string; positive_marks: number; negative_marks: number }[]
    }) => adminApi.addExamScoresBulk(examId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['examResults', examId] })
      qc.invalidateQueries({ queryKey: ['studentScores'] })
    },
  })
}
