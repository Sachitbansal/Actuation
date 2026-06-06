export type Role = 'admin' | 'student'
export type Category = 'CBSE' | 'JEE_MAIN' | 'JEE_ADV'
export type Subject = 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS'

export const SUBJECT_LIST: Subject[] = ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS']
export const SUBJECT_LABEL: Record<Subject, string> = {
  PHYSICS: 'Physics',
  CHEMISTRY: 'Chemistry',
  MATHEMATICS: 'Maths',
}
export const CATEGORY_LABEL: Record<Category, string> = {
  CBSE: 'CBSE',
  JEE_MAIN: 'JEE Main',
  JEE_ADV: 'JEE Advanced',
}

export interface Student {
  id: number
  name: string
  grade: number
  enrollment_date: string
  share_token: string
}

export interface Exam {
  id: number
  title: string
  exam_date: string
  category: Category
  grade: number
  subjects: string
  created_by: number
}

export interface SubjectScore {
  subject: Subject
  positive_marks: number
  negative_marks: number
  net_marks: number
}

export interface ExamScoreGroup {
  exam: Exam
  scores: SubjectScore[]
  total_net: number
}

export interface StudentExamResult {
  student_id: number
  student_name: string
  scores: SubjectScore[]
  total_net: number
}

export interface AuthResponse {
  access_token: string
  token_type: string
  role: Role
  student_id: number | null
}

export interface RankingEntry {
  rank: number
  student_id: number
  name: string
  total: number
}

export interface RankingEntryAdmin extends RankingEntry {
  physics: number
  chemistry: number
  mathematics: number
}
