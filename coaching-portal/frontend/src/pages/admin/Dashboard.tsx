import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { useStudents, useCreateStudent } from '../../hooks/useAdmin'
import { useTeachers } from '../../hooks/useSuperAdmin'
import { useAuth } from '../../contexts/AuthContext'
import { GRADES, GRADE_LABEL, type Student } from '../../types'

interface AddStudentForm {
  name: string
  grade: number
  teacher_id: number | null
}

export default function AdminDashboard() {
  const { role } = useAuth()
  const isSuperAdmin = role === 'super_admin'
  const [activeGrade, setActiveGrade] = useState<number | undefined>(undefined)
  const [search, setSearch] = useState('')
  const { data: students = [], isLoading } = useStudents(activeGrade, search || undefined)
  const { data: teachers = [] } = useTeachers()
  const createMutation = useCreateStudent()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<AddStudentForm>({ name: '', grade: 11, teacher_id: null })
  const [formError, setFormError] = useState('')

  const grouped = GRADES.reduce<Record<number, Student[]>>((acc, g) => {
    acc[g] = students.filter(s => s.grade === g)
    return acc
  }, {} as Record<number, Student[]>)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    try {
      await createMutation.mutateAsync(form)
      setShowForm(false)
      setForm({ name: '', grade: 11, teacher_id: null })
    } catch {
      setFormError('Failed to create student.')
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-6">

        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Students</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{students.length} enrolled</p>
          </div>
          {isSuperAdmin && (
            <button onClick={() => setShowForm(true)} className="btn-primary">
              + Add Student
            </button>
          )}
        </div>

        {/* Search + grade tabs */}
        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search students by name…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input pl-9 pr-9"
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex gap-2 mb-5 flex-wrap">
          <button onClick={() => setActiveGrade(undefined)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${activeGrade === undefined ? 'tab-active' : 'tab-inactive'}`}>
            All
          </button>
          {GRADES.map(g => (
            <button key={g} onClick={() => setActiveGrade(g)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${activeGrade === g ? 'tab-active' : 'tab-inactive'}`}>
              {GRADE_LABEL[g]}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card h-20 animate-pulse bg-gray-100 dark:bg-gray-800" />
            ))}
          </div>
        ) : search ? (
          students.length === 0
            ? <div className="card p-12 text-center">
                <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><Search size={22} /></div>
                <p className="text-gray-500 dark:text-gray-400">No students found for "{search}"</p>
              </div>
            : <StudentGrid students={students} />
        ) : activeGrade === undefined ? (
          GRADES.map(g => grouped[g].length > 0 && (
            <div key={g} className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <h2 className="font-semibold text-gray-700 dark:text-gray-300">{GRADE_LABEL[g]}</h2>
                <span className="text-xs bg-brand-100 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded-full font-medium">
                  {grouped[g].length}
                </span>
              </div>
              <StudentGrid students={grouped[g]} />
            </div>
          ))
        ) : (
          <>
            {grouped[activeGrade].length === 0
              ? <p className="text-gray-400 text-sm text-center py-12">No students in {GRADE_LABEL[activeGrade]}.</p>
              : <StudentGrid students={grouped[activeGrade]} />
            }
          </>
        )}
      </div>

      {/* Add Student Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add Student</h2>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Full Name</label>
                <input placeholder="Student name" required value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="input" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Grade</label>
                <select value={form.grade} onChange={e => setForm({ ...form, grade: Number(e.target.value) })}
                  className="input">
                  {GRADES.map(g => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Teacher (optional)</label>
                <select value={form.teacher_id ?? ''} onChange={e => setForm({ ...form, teacher_id: e.target.value ? Number(e.target.value) : null })}
                  className="input">
                  <option value="">— None —</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.subject})</option>)}
                </select>
              </div>
              {formError && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3">
                  <p className="text-sm text-red-600 dark:text-red-400">{formError}</p>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                  {createMutation.isPending ? 'Creating…' : 'Create'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost flex-1">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function StudentGrid({ students }: { students: Student[] }) {
  if (!students.length) return <p className="text-gray-400 text-sm">No students.</p>
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {students.map(s => (
        <Link key={s.id} to={`/admin/students/${s.id}`}
          className="card p-3 sm:p-4 hover:shadow-md transition-all group">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-sm font-black mb-2.5">
            {s.name.charAt(0).toUpperCase()}
          </div>
          <p className="font-semibold text-gray-900 dark:text-white truncate text-sm group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
            {s.name}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{GRADE_LABEL[s.grade] ?? `Grade ${s.grade}`} • #{s.id}</p>
        </Link>
      ))}
    </div>
  )
}
