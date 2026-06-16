import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { ClipboardList, ExternalLink } from 'lucide-react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import ExamScoreCard from '../../components/ExamScoreCard'
import { useStudent, useStudentScores, useUpdateStudent, useDeleteStudent } from '../../hooks/useAdmin'
import { useTeachers } from '../../hooks/useSuperAdmin'
import { useAuth } from '../../contexts/AuthContext'
import { CATEGORY_LABEL, GRADES, GRADE_LABEL, type Category } from '../../types'

const CATEGORIES = [undefined, 'CBSE', 'JEE_MAIN', 'JEE_ADV', 'NEET'] as const

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>()
  const studentId = Number(id)
  const navigate = useNavigate()
  const { role } = useAuth()
  const isSuperAdmin = role === 'super_admin'
  const [category, setCategory] = useState<Category | undefined>()
  const { data: student, isLoading: loadingStudent } = useStudent(studentId)
  const { data: scoreGroups = [], isLoading: loadingScores } = useStudentScores(studentId, category)
  const { data: teachers = [] } = useTeachers()
  const updateStudentMutation = useUpdateStudent(studentId)
  const deleteStudentMutation = useDeleteStudent()

  const [editingStudent, setEditingStudent] = useState(false)
  const [studentForm, setStudentForm] = useState<{ name: string; grade: number; teacher_id: number | null }>({ name: '', grade: 11, teacher_id: null })
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateStudentMutation.mutateAsync(studentForm)
    setEditingStudent(false)
  }

  const totalOverTime = [...scoreGroups].reverse().map(g => ({
    name: g.exam.title.length > 12 ? g.exam.title.slice(0, 12) + '…' : g.exam.title,
    Total: parseFloat(g.total_net.toFixed(1)),
  }))

  const subjectOverTime = [...scoreGroups].reverse().map(g => {
    const row: Record<string, string | number> = {
      name: g.exam.title.length > 12 ? g.exam.title.slice(0, 12) + '…' : g.exam.title,
    }
    for (const s of g.scores) {
      row[s.subject.charAt(0) + s.subject.slice(1).toLowerCase()] = parseFloat(s.net_marks.toFixed(1))
    }
    return row
  })

  const subjectKeys = Array.from(new Set(scoreGroups.flatMap(g => g.scores.map(s => s.subject.charAt(0) + s.subject.slice(1).toLowerCase()))))
  const SUBJECT_LINE_COLORS: Record<string, string> = {
    Physics: '#6366f1', Chemistry: '#06b6d4', Mathematics: '#f59e0b', Biology: '#10b981', Science: '#8b5cf6',
  }

  if (loadingStudent) return <div className="min-h-screen"><Navbar /><p className="p-8 text-gray-400">Loading…</p></div>
  if (!student) return <div className="min-h-screen"><Navbar /><p className="p-8 text-red-500">Student not found</p></div>

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* Profile card */}
        <div className="card p-4 sm:p-6 mb-5">
          <div className="flex justify-between items-start gap-3">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xl sm:text-2xl font-black shadow-lg shadow-brand-500/20 shrink-0">
                {student.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white leading-tight">{student.name}</h1>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                  {GRADE_LABEL[student.grade] ?? `Grade ${student.grade}`} &bull; Enrolled {new Date(student.enrollment_date).toLocaleDateString('en-IN')}
                  {student.teacher_name && <> &bull; {student.teacher_name}</>}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  <Link to={`/student/${student.id}`} target="_blank" rel="noreferrer"
                    className="text-brand-500 hover:text-brand-600 font-mono hover:underline inline-flex items-center gap-1">
                    /student/{student.id} <ExternalLink size={11} />
                  </Link>
                </p>
              </div>
            </div>
            {isSuperAdmin && (
              <div className="flex gap-2 shrink-0">
                <button onClick={() => { setEditingStudent(true); setStudentForm({ name: student.name, grade: student.grade, teacher_id: student.teacher_id ?? null }) }}
                  className="btn-ghost text-sm">
                  Edit
                </button>
                <button onClick={() => setConfirmDelete(true)}
                  className="text-sm text-red-400 hover:text-red-600 dark:hover:text-red-400 px-3 py-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors font-medium">
                  Delete
                </button>
              </div>
            )}
          </div>
          {scoreGroups.length > 0 && (
            <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-gray-100 dark:border-gray-800">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Exams Taken</p>
                <p className="text-2xl font-black text-gray-900 dark:text-white">{scoreGroups.length}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Best Score</p>
                <p className="text-2xl font-black text-brand-500">{Math.max(...scoreGroups.map(g => g.total_net)).toFixed(1)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Average</p>
                <p className="text-2xl font-black text-gray-900 dark:text-white">
                  {(scoreGroups.reduce((s, g) => s + g.total_net, 0) / scoreGroups.length).toFixed(1)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Charts */}
        {scoreGroups.length >= 2 && !category && (
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div className="card p-4">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Total Score Trend</p>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={totalOverTime}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }} />
                  <Line type="monotone" dataKey="Total" stroke="#f97316" strokeWidth={2.5} dot={{ r: 4, fill: '#f97316' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-4">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Subject Trends</p>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={subjectOverTime}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }} />
                  <Legend />
                  {subjectKeys.map(key => (
                    <Line key={key} type="monotone" dataKey={key} stroke={SUBJECT_LINE_COLORS[key] ?? '#6b7280'} strokeWidth={2} dot={{ r: 3 }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Category filter */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {CATEGORIES.map(cat => (
            <button key={String(cat)} onClick={() => setCategory(cat as Category | undefined)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${category === cat ? 'tab-active' : 'tab-inactive'}`}>
              {cat ? CATEGORY_LABEL[cat as Category] : 'All'}
            </button>
          ))}
        </div>

        {loadingScores ? (
          <p className="text-gray-400 text-sm">Loading scores…</p>
        ) : scoreGroups.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><ClipboardList size={22} /></div>
            <p className="text-gray-400 text-sm mb-3">No scores yet.</p>
            <Link to="/admin/exams" className="text-sm text-brand-500 hover:text-brand-600 font-medium">
              Go to Exams → to add marks
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {scoreGroups.map(g => <ExamScoreCard key={g.exam.id} group={g} />)}
          </div>
        )}
      </div>

      {/* Edit student modal */}
      {editingStudent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card p-6 w-full max-w-sm mx-4 shadow-2xl">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Edit Student</h2>
            <form onSubmit={handleEditStudent} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Name</label>
                <input value={studentForm.name}
                  onChange={e => setStudentForm({ ...studentForm, name: e.target.value })}
                  className="input" placeholder="Name" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Grade</label>
                <select value={studentForm.grade}
                  onChange={e => setStudentForm({ ...studentForm, grade: Number(e.target.value) })}
                  className="input">
                  {GRADES.map(g => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Teacher</label>
                <select value={studentForm.teacher_id ?? ''}
                  onChange={e => setStudentForm({ ...studentForm, teacher_id: e.target.value ? Number(e.target.value) : null })}
                  className="input">
                  <option value="">— None —</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.subject})</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={updateStudentMutation.isPending} className="btn-primary flex-1">
                  {updateStudentMutation.isPending ? 'Saving…' : 'Save'}
                </button>
                <button type="button" onClick={() => setEditingStudent(false)} className="btn-ghost flex-1">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete Student"
          message={`Delete ${student.name}? This cannot be undone.`}
          confirmLabel="Delete"
          onConfirm={async () => {
            await deleteStudentMutation.mutateAsync(student.id)
            navigate('/admin/dashboard')
          }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  )
}
