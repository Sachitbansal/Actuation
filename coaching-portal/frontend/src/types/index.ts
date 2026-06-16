export type Role = 'super_admin' | 'admin'
export type Category = 'CBSE' | 'JEE_MAIN' | 'JEE_ADV' | 'NEET'
export type Subject = 'PHYSICS' | 'CHEMISTRY' | 'MATHEMATICS' | 'BIOLOGY' | 'SCIENCE'

export const SUBJECT_LIST: Subject[] = ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS', 'BIOLOGY', 'SCIENCE']
export const SUBJECT_LABEL: Record<Subject, string> = {
  PHYSICS: 'Physics',
  CHEMISTRY: 'Chemistry',
  MATHEMATICS: 'Maths',
  BIOLOGY: 'Biology',
  SCIENCE: 'Science',
}
export const CATEGORY_LABEL: Record<Category, string> = {
  CBSE: 'CBSE',
  JEE_MAIN: 'JEE Main',
  JEE_ADV: 'JEE Advanced',
  NEET: 'NEET',
}

export const GRADES = [8, 9, 10, 11, 12, 13]
export const GRADE_LABEL: Record<number, string> = {
  8: 'Grade 8',
  9: 'Grade 9',
  10: 'Grade 10',
  11: 'Grade 11',
  12: 'Grade 12',
  13: 'Dropper',
}

export interface Teacher {
  id: number
  name: string
  subject: string
}

export interface Student {
  id: number
  name: string
  grade: number
  enrollment_date: string
  teacher_id?: number | null
  teacher_name?: string | null
}

export interface ExamSubjectInfo {
  subject: Subject
  max_marks: number | null
}

export interface Exam {
  id: number
  title: string
  exam_date: string
  category: Category
  grade: number
  subjects: ExamSubjectInfo[]
  total_max_marks: number | null
  created_by: number
}

export interface SubjectScore {
  subject: Subject
  positive_marks: number
  negative_marks: number
  net_marks: number
  max_marks?: number | null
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
}

export interface RankingEntry {
  rank: number
  student_id: number
  name: string
  total: number
}

export interface RankingEntryAdmin extends RankingEntry {
  subjects: Record<string, number>
}

export interface PublicStudentProfile {
  student: Student
  scores: ExamScoreGroup[]
}
