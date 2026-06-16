import { useQuery } from '@tanstack/react-query'
import * as publicApi from '../api/public'

export const usePublicStudent = (id: number) =>
  useQuery({ queryKey: ['publicStudent', id], queryFn: () => publicApi.getPublicStudent(id), enabled: !!id })

export const usePublicExams = (id: number, category?: string) =>
  useQuery({
    queryKey: ['publicExams', id, category],
    queryFn: () => publicApi.getPublicExams(id, category),
    enabled: !!id,
  })

export const usePublicRankings = (id: number, examId: number) =>
  useQuery({
    queryKey: ['publicRankings', id, examId],
    queryFn: () => publicApi.getPublicRankings(id, examId),
    enabled: !!id && !!examId,
  })
