import { useQuery } from '@tanstack/react-query'
import { getSharedProfile } from '../api/share'

export const useSharedProfile = (token: string) =>
  useQuery({ queryKey: ['share', token], queryFn: () => getSharedProfile(token) })
