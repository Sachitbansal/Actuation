import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as superAdminApi from '../api/superAdmin'

export const useTeachers = () =>
  useQuery({ queryKey: ['teachers'], queryFn: superAdminApi.getTeachers })

export const useCreateTeacher = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: superAdminApi.createTeacher,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teachers'] }),
  })
}

export const useDeleteTeacher = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: superAdminApi.deleteTeacher,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teachers'] }),
  })
}
