import { useQuery, useMutation } from '@tanstack/react-query'
import * as studentApi from '../api/student'

export const useMyProfile = () =>
  useQuery({ queryKey: ['myProfile'], queryFn: studentApi.getMyProfile })

export const useMyScores = (category?: string) =>
  useQuery({ queryKey: ['myScores', category], queryFn: () => studentApi.getMyScores(category) })

export const useStudentExams = (category?: string) =>
  useQuery({ queryKey: ['studentExams', category], queryFn: () => studentApi.getStudentExams(category) })

export const useStudentRankings = (examId: number) =>
  useQuery({
    queryKey: ['studentRankings', examId],
    queryFn: () => studentApi.getStudentRankings(examId),
    enabled: !!examId,
  })

export const useChangeMyPassword = () =>
  useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      studentApi.changeMyPassword(currentPassword, newPassword),
  })
