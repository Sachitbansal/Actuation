import axios from 'axios'
import type { Student, ExamScoreGroup } from '../types'

export interface ShareData {
  student: Student
  scores: ExamScoreGroup[]
}

export const getSharedProfile = (token: string) =>
  axios.get<ShareData>(`/api/v1/share/${token}`).then((r) => r.data)
