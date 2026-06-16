import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X, ClipboardList, ChevronRight } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { useExams, useCreateExam } from '../../hooks/useAdmin'
import type { Category, Subject, ExamSubjectInfo } from '../../types'
import { CATEGORY_LABEL, SUBJECT_LABEL, GRADES, GRADE_LABEL } from '../../types'

const CATEGORIES: Category[] = ['CBSE', 'JEE_MAIN', 'JEE_ADV', 'NEET']

const CATEGORY_SUBJECT_DEFAULTS: Record<string, { subject: Subject; defaultMax: number }[]> = {
  JEE_MAIN: [
    { subject: 'PHYSICS', defaultMax: 100 },
    { subject: 'CHEMISTRY', defaultMax: 100 },
    { subject: 'MATHEMATICS', defaultMax: 100 },
  ],
  JEE_ADV: [
    { subject: 'PHYSICS', defaultMax: 100 },
    { subject: 'CHEMISTRY', defaultMax: 100 },
    { subject: 'MATHEMATICS', defaultMax: 100 },
  ],
  NEET: [
    { subject: 'PHYSICS', defaultMax: 180 },
    { subject: 'CHEMISTRY', defaultMax: 180 },
    { subject: 'BIOLOGY', defaultMax: 180 },
  ],
}

const CBSE_SUBJECTS: Subject[] = ['MATHEMATICS', 'SCIENCE']

interface CreateForm {
  title: string
  exam_date: string
  category: Category
  grade: number
  cbseSubject: Subject
  subjectMarks: Record<string, number>
}

const catBadge: Record<string, string> = {
  CBSE: 'bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400',
  JEE_MAIN: 'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400',
  JEE_ADV: 'bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400',
  NEET: 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400',
}

const defaultFormForCategory = (category: Category): Pick<CreateForm, 'cbseSubject' | 'subjectMarks'> => {
  if (category === 'CBSE') {
    return { cbseSubject: 'MATHEMATICS', subjectMarks: {} }
  }
  const subjects = CATEGORY_SUBJECT_DEFAULTS[category] ?? []
  return {
    cbseSubject: 'MATHEMATICS',
    subjectMarks: Object.fromEntries(subjects.map(s => [s.subject, s.defaultMax])),
  }
}

export default function AdminExams() {
  const [filterGrade, setFilterGrade] = useState<number | undefined>()
  const [filterCat, setFilterCat] = useState<string | undefined>()
  const [search, setSearch] = useState('')
  const { data: exams = [], isLoading } = useExams(filterCat, filterGrade)
  const createMutation = useCreateExam()

  const filtered = search.trim()
    ? exams.filter(e => e.title.toLowerCase().includes(search.toLowerCase()))
    : exams

  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<CreateForm>({
    title: '', exam_date: '', category: 'JEE_MAIN', grade: 11,
    ...defaultFormForCategory('JEE_MAIN'),
  })
  const [error, setError] = useState('')

  const isCBSE = form.category === 'CBSE'

  const handleCategoryChange = (c: Category) => {
    setForm(f => ({ ...f, category: c, ...defaultFormForCategory(c) }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    let subjects: ExamSubjectInfo[]
    if (isCBSE) {
      subjects = [{ subject: form.cbseSubject, max_marks: null }]
    } else {
      subjects = Object.entries(form.subjectMarks).map(([subject, max_marks]) => ({
        subject: subject as Subject,
        max_marks,
      }))
    }

    try {
      await createMutation.mutateAsync({
        title: form.title,
        exam_date: form.exam_date,
        category: form.category,
        grade: form.grade,
        subjects,
      })
      setShowModal(false)
      setForm({ title: '', exam_date: '', category: 'JEE_MAIN', grade: 11, ...defaultFormForCategory('JEE_MAIN') })
    } catch {
      setError('Failed to create exam')
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Exams</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{filtered.length} of {exams.length} exams</p>
          </div>
          <button onClick={() => setShowModal(true)} className="btn-primary">
            + New Exam
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search exams by name…"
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

        {/* Filters */}
        <div className="card p-3 mb-5 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setFilterGrade(undefined)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filterGrade === undefined ? 'tab-active' : 'tab-inactive'}`}>
              All
            </button>
            {GRADES.map(g => (
              <button key={g} onClick={() => setFilterGrade(g)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filterGrade === g ? 'tab-active' : 'tab-inactive'}`}>
                {GRADE_LABEL[g]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setFilterCat(undefined)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${!filterCat ? 'tab-active' : 'tab-inactive'}`}>
              All Types
            </button>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setFilterCat(c)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filterCat === c ? 'tab-active' : 'tab-inactive'}`}>
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <p className="text-gray-400 text-sm text-center py-12">Loading…</p>
        ) : exams.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><ClipboardList size={22} /></div>
            <p className="text-gray-500 dark:text-gray-400 mb-4">No exams yet.</p>
            <button onClick={() => setShowModal(true)} className="btn-primary inline-flex">
              Create First Exam
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><Search size={22} /></div>
            <p className="text-gray-500 dark:text-gray-400">No exams match "{search}"</p>
            <button onClick={() => setSearch('')} className="text-sm text-brand-500 mt-2 hover:underline">Clear search</button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(exam => (
              <Link key={exam.id} to={`/admin/exams/${exam.id}`}
                className="card p-4 flex items-center justify-between hover:shadow-md transition-all group block">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {exam.title}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {GRADE_LABEL[exam.grade] ?? `Grade ${exam.grade}`} &bull;{' '}
                    {new Date(exam.exam_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {' • '}{exam.subjects.map(s => SUBJECT_LABEL[s.subject]).join(', ')}
                    {exam.total_max_marks != null && ` • Max ${exam.total_max_marks}`}
                  </p>
                </div>
                <div className="flex items-center gap-3 ml-4 shrink-0">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${catBadge[exam.category]}`}>
                    {CATEGORY_LABEL[exam.category]}
                  </span>
                  <ChevronRight size={16} className="text-gray-400 dark:text-gray-600 group-hover:text-brand-500 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card p-6 w-full max-w-md mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">New Exam</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Exam Title</label>
                <input placeholder="e.g. JEE Main Jan 2025 Mock 1" required
                  value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  className="input" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Date</label>
                  <input type="date" required value={form.exam_date}
                    onChange={e => setForm({ ...form, exam_date: e.target.value })}
                    className="input" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Grade</label>
                  <select value={form.grade} onChange={e => setForm({ ...form, grade: Number(e.target.value) })}
                    className="input">
                    {GRADES.map(g => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Exam Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {CATEGORIES.map(c => (
                    <button key={c} type="button"
                      onClick={() => handleCategoryChange(c)}
                      className={`py-2 text-xs font-semibold rounded-xl border transition-colors ${
                        form.category === c
                          ? 'bg-brand-500 text-white border-brand-500'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}>
                      {CATEGORY_LABEL[c]}
                    </button>
                  ))}
                </div>
              </div>

              {isCBSE ? (
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Subject</label>
                  <div className="flex gap-2">
                    {CBSE_SUBJECTS.map(s => (
                      <button key={s} type="button" onClick={() => setForm({ ...form, cbseSubject: s })}
                        className={`flex-1 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                          form.cbseSubject === s
                            ? 'bg-brand-500 text-white border-brand-500'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}>
                        {SUBJECT_LABEL[s]}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">Obtained marks only — no max marks for CBSE.</p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Max Marks per Subject</label>
                  <div className="space-y-2">
                    {Object.keys(form.subjectMarks).map(subject => (
                      <div key={subject} className="flex items-center gap-2">
                        <span className="text-sm text-gray-700 dark:text-gray-300 w-24">{SUBJECT_LABEL[subject as Subject]}</span>
                        <input type="number" min={1} required value={form.subjectMarks[subject]}
                          onChange={e => setForm({ ...form, subjectMarks: { ...form.subjectMarks, [subject]: Number(e.target.value) } })}
                          className="input" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3">
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                  {createMutation.isPending ? 'Creating…' : 'Create Exam'}
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="btn-ghost flex-1">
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
