import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { BarChart2, PenLine, Trophy, FileText, Check, X } from 'lucide-react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import {
  useExam, useExamResults, useStudents,
  useAddExamScoresBulk, useDeleteStudentScores, useDeleteExam,
} from '../../hooks/useAdmin'
import type { Student, Subject, StudentExamResult } from '../../types'
import { SUBJECT_LABEL, CATEGORY_LABEL, GRADE_LABEL } from '../../types'

interface SubjectEntry { positive_marks: number; negative_marks: number }
type SubjectMap = Record<string, SubjectEntry>

const SUBJECT_COLORS: Record<string, string> = {
  PHYSICS: '#6366f1',
  CHEMISTRY: '#06b6d4',
  MATHEMATICS: '#f59e0b',
  BIOLOGY: '#10b981',
  SCIENCE: '#8b5cf6',
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card px-4 py-3">
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{label}</p>
      <p className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{value}</p>
      {sub && <p className="text-xs text-brand-500 mt-0.5">{sub}</p>}
    </div>
  )
}

function computeStats(results: StudentExamResult[], subjects: Subject[]) {
  if (!results.length) return null
  const totals = results.map(r => r.total_net)
  const classAvg = totals.reduce((a, b) => a + b, 0) / totals.length
  const topScore = Math.max(...totals)
  const subjectStats = subjects.map(s => {
    const scores = results.flatMap(r => r.scores.filter(sc => sc.subject === s).map(sc => sc.net_marks))
    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
    const max = scores.length ? Math.max(...scores) : 0
    const min = scores.length ? Math.min(...scores) : 0
    return { subject: s, avg, max, min, attempted: scores.length }
  })
  const top5 = [...results].sort((a, b) => b.total_net - a.total_net).slice(0, 5)
  return { classAvg, topScore, subjectStats, top5, total: results.length }
}

const placeholderStudent = (id: number, name: string, grade: number): Student => ({
  id, name, grade, enrollment_date: '', teacher_id: null, teacher_name: null,
})

export default function ExamDetail() {
  const { id } = useParams<{ id: string }>()
  const examId = Number(id)
  const navigate = useNavigate()
  const { data: exam, isLoading: loadingExam } = useExam(examId)
  const { data: results = [], isLoading: loadingResults } = useExamResults(examId)
  const addScoresMutation = useAddExamScoresBulk(examId)
  const deleteScoresMutation = useDeleteStudentScores(examId)
  const deleteExamMutation = useDeleteExam()

  const [search, setSearch] = useState('')
  const { data: students = [] } = useStudents(exam?.grade, search || undefined)

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [showSearch, setShowSearch] = useState(false)
  const [marks, setMarks] = useState<SubjectMap>({})
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [deleteStudentId, setDeleteStudentId] = useState<number | null>(null)
  const [deleteStudentName, setDeleteStudentName] = useState('')
  const [confirmDeleteExam, setConfirmDeleteExam] = useState(false)
  const [activeTab, setActiveTab] = useState<'analytics' | 'entry'>('analytics')

  const isCBSE = exam?.category === 'CBSE'
  const examSubjects = useMemo(
    () => exam ? exam.subjects.map(s => s.subject) : [],
    [exam]
  )
  const maxMarksBySubject = useMemo(
    () => exam ? Object.fromEntries(exam.subjects.map(s => [s.subject, s.max_marks])) as Record<string, number | null> : {},
    [exam]
  )
  const stats = useMemo(() => computeStats(results, examSubjects), [results, examSubjects])

  const openForStudent = (student: Student) => {
    setSelectedStudent(student)
    setShowSearch(false)
    setSaveError('')
    setSaveSuccess(false)
    const existing = results.find(r => r.student_id === student.id)
    const init: SubjectMap = {}
    for (const s of examSubjects) {
      const ex = existing?.scores.find(sc => sc.subject === s)
      init[s] = { positive_marks: ex?.positive_marks ?? 0, negative_marks: ex?.negative_marks ?? 0 }
    }
    setMarks(init)
    setActiveTab('entry')
  }

  const handleSave = async () => {
    if (!selectedStudent) return
    setSaveError('')
    for (const s of examSubjects) {
      const max = maxMarksBySubject[s]
      if (max != null && (marks[s]?.positive_marks ?? 0) > max) {
        setSaveError(`${SUBJECT_LABEL[s]}: positive marks cannot exceed ${max}`)
        return
      }
    }
    try {
      await addScoresMutation.mutateAsync({
        student_id: selectedStudent.id,
        subjects: examSubjects.map(s => ({
          subject: s,
          positive_marks: Number(marks[s]?.positive_marks ?? 0),
          negative_marks: Number(marks[s]?.negative_marks ?? 0),
        })),
      })
      setSaveSuccess(true)
      setSelectedStudent(null)
      setActiveTab('analytics')
    } catch (e: any) {
      setSaveError(e?.response?.data?.detail ?? 'Failed to save')
    }
  }

  const catBadge: Record<string, string> = {
    CBSE: 'bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400',
    JEE_MAIN: 'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400',
    JEE_ADV: 'bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400',
    NEET: 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400',
  }

  if (loadingExam) return <div className="min-h-screen"><Navbar /><p className="p-8 text-gray-400">Loading…</p></div>
  if (!exam) return <div className="min-h-screen"><Navbar /><p className="p-8 text-red-500">Exam not found</p></div>

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="card p-5 mb-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${catBadge[exam.category]}`}>
                  {CATEGORY_LABEL[exam.category]}
                </span>
                <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2.5 py-1 rounded-full">
                  {GRADE_LABEL[exam.grade] ?? `Grade ${exam.grade}`}
                </span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{exam.title}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {new Date(exam.exam_date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                {' • '}{exam.subjects.map(s => SUBJECT_LABEL[s.subject]).join(', ')}
                {exam.total_max_marks != null && ` • Max ${exam.total_max_marks}`}
              </p>
            </div>
            <button onClick={() => setConfirmDeleteExam(true)}
              className="text-sm text-red-400 hover:text-red-600 dark:hover:text-red-400 px-3 py-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors font-medium shrink-0">
              Delete Exam
            </button>
          </div>
        </div>

        {/* Stats row */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <StatCard label="Students" value={String(stats.total)} />
            <StatCard label="Class Average" value={stats.classAvg.toFixed(1)} />
            <StatCard label="Top Score" value={stats.topScore.toFixed(1)} />
            <StatCard label="Subjects" value={examSubjects.map(s => s.charAt(0)).join('')} />
          </div>
        )}

        {/* Tab switcher */}
        <div className="flex gap-2 mb-5">
          {(['analytics', 'entry'] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${activeTab === t ? 'tab-active' : 'tab-inactive'}`}>
              {t === 'analytics' ? <BarChart2 size={14} /> : <PenLine size={14} />}
              <span className="sm:hidden">{t === 'analytics' ? 'Stats' : 'Marks'}</span>
              <span className="hidden sm:inline">{t === 'analytics' ? 'Analytics' : 'Add / Edit Marks'}</span>
            </button>
          ))}
        </div>

        {/* Analytics tab */}
        {activeTab === 'analytics' && (
          <>
            {!stats || results.length === 0 ? (
              <div className="card p-12 text-center">
                <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400">
                  <FileText size={24} />
                </div>
                <p className="text-gray-500 dark:text-gray-400">No marks entered yet.</p>
                <button onClick={() => setActiveTab('entry')} className="btn-primary mt-4 inline-flex">
                  Add Marks
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Subject stats + bar chart */}
                <div className="grid md:grid-cols-2 gap-5">
                  {/* Subject averages chart */}
                  <div className="card p-5">
                    <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Subject Averages</h2>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={stats.subjectStats.map(s => ({
                        name: SUBJECT_LABEL[s.subject],
                        Avg: parseFloat(s.avg.toFixed(1)),
                        Max: parseFloat(s.max.toFixed(1)),
                      }))} barGap={4}>
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'currentColor' }} />
                        <YAxis tick={{ fontSize: 11, fill: 'currentColor' }} />
                        <Tooltip
                          contentStyle={{ background: 'var(--tw-bg-white, #fff)', borderRadius: 12, border: '1px solid #e5e7eb' }}
                        />
                        <Bar dataKey="Avg" radius={[6, 6, 0, 0]}>
                          {stats.subjectStats.map(s => (
                            <Cell key={s.subject} fill={SUBJECT_COLORS[s.subject]} />
                          ))}
                        </Bar>
                        <Bar dataKey="Max" radius={[6, 6, 0, 0]} fill="#e5e7eb" opacity={0.6} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Subject breakdown table */}
                  <div className="card p-5">
                    <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Subject Breakdown</h2>
                    <div className="space-y-3">
                      {stats.subjectStats.map(s => (
                        <div key={s.subject}>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-medium" style={{ color: SUBJECT_COLORS[s.subject] }}>
                              {SUBJECT_LABEL[s.subject]}
                            </span>
                            <span className="text-sm font-bold text-gray-900 dark:text-white">{s.avg.toFixed(1)} avg</span>
                          </div>
                          <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all"
                              style={{
                                width: `${s.max > 0 ? (s.avg / s.max) * 100 : 0}%`,
                                backgroundColor: SUBJECT_COLORS[s.subject],
                              }} />
                          </div>
                          <div className="flex justify-between mt-1">
                            <span className="text-xs text-gray-400">Min: {s.min.toFixed(1)}</span>
                            <span className="text-xs text-gray-400">Max: {s.max.toFixed(1)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Top 5 */}
                <div className="card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Trophy size={16} className="text-brand-500" />
                    <h2 className="font-semibold text-gray-900 dark:text-white">Top 5 Students</h2>
                  </div>
                  <div className="space-y-3">
                    {stats.top5.map((r, i) => {
                      const pct = stats.topScore > 0 ? (r.total_net / stats.topScore) * 100 : 0
                      const rankColors = [
                        'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-700 dark:text-yellow-400',
                        'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300',
                        'bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400',
                        'bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400',
                        'bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400',
                      ]
                      return (
                        <div key={r.student_id} className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${rankColors[i]}`}>
                            {i + 1}
                          </span>
                          <div className="flex-1">
                            <div className="flex justify-between mb-1">
                              <span className="text-sm font-semibold text-gray-900 dark:text-white">{r.student_name}</span>
                              <span className="text-sm font-bold text-brand-500">{r.total_net.toFixed(1)}</span>
                            </div>
                            <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all"
                                style={{ width: `${pct}%` }} />
                            </div>
                            <div className="flex gap-3 mt-1">
                              {r.scores.map(s => (
                                <span key={s.subject} className="text-xs" style={{ color: SUBJECT_COLORS[s.subject] }}>
                                  {s.subject.charAt(0)}: {s.net_marks.toFixed(1)}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* All students */}
                <div className="card overflow-hidden">
                  <div className="px-5 pt-5 pb-3 flex justify-between items-center">
                    <h2 className="font-semibold text-gray-900 dark:text-white">All Results</h2>
                    <span className="text-sm text-gray-400">{results.length} students</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[420px]">
                      <thead>
                        <tr className="border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                          <th className="text-left px-3 sm:px-5 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">#</th>
                          <th className="text-left px-3 sm:px-5 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Student</th>
                          {examSubjects.map(s => (
                            <th key={s} className="text-right px-2 sm:px-4 py-2.5 text-xs font-semibold uppercase tracking-wide" style={{ color: SUBJECT_COLORS[s] }}>
                              {s.charAt(0)}
                            </th>
                          ))}
                          <th className="text-right px-3 sm:px-5 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total</th>
                          <th className="px-2 sm:px-3 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {[...results].sort((a, b) => b.total_net - a.total_net).map((r, i) => (
                          <tr key={r.student_id} className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                            <td className="px-3 sm:px-5 py-2.5 font-bold text-brand-500">#{i + 1}</td>
                            <td className="px-3 sm:px-5 py-2.5 font-medium text-gray-900 dark:text-white">{r.student_name}</td>
                            {examSubjects.map(s => {
                              const sc = r.scores.find(x => x.subject === s)
                              return (
                                <td key={s} className="px-2 sm:px-4 py-2.5 text-right text-gray-700 dark:text-gray-300">
                                  {sc ? sc.net_marks.toFixed(1) : '—'}
                                </td>
                              )
                            })}
                            <td className="px-3 sm:px-5 py-2.5 text-right font-bold text-gray-900 dark:text-white">{r.total_net.toFixed(1)}</td>
                            <td className="px-2 sm:px-3 py-2.5">
                              <button
                                onClick={() => openForStudent(placeholderStudent(r.student_id, r.student_name, exam.grade))}
                                className="text-xs text-brand-500 hover:text-brand-600 font-medium">
                                Edit
                              </button>
                              <button
                                onClick={() => { setDeleteStudentId(r.student_id); setDeleteStudentName(r.student_name) }}
                                className="text-xs text-red-400 hover:text-red-600 font-medium ml-2">
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Entry tab */}
        {activeTab === 'entry' && (
          <div className="grid md:grid-cols-2 gap-5">
            {/* Add marks form */}
            <div className="card p-5">
              <h2 className="font-semibold text-gray-900 dark:text-white mb-4">
                {selectedStudent ? `Marks for ${selectedStudent.name}` : 'Select a student'}
              </h2>

              {!selectedStudent ? (
                <>
                  <button onClick={() => setShowSearch(true)}
                    className="w-full border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl py-8 text-sm text-gray-400 hover:border-brand-400 hover:text-brand-500 transition-colors">
                    + Select Student
                  </button>
                  {saveSuccess && (
                    <div className="mt-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl p-3 text-sm text-green-600 dark:text-green-400 text-center">
                      <span className="flex items-center justify-center gap-1"><Check size={13} /> Marks saved successfully</span>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-5 p-3 bg-brand-50 dark:bg-brand-950/20 border border-brand-100 dark:border-brand-900 rounded-xl">
                    <div>
                      <p className="font-semibold text-brand-800 dark:text-brand-300">{selectedStudent.name}</p>
                      <p className="text-xs text-brand-500">{GRADE_LABEL[selectedStudent.grade] ?? `Grade ${selectedStudent.grade}`}</p>
                    </div>
                    <button onClick={() => setSelectedStudent(null)} className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                      <X size={12} /> Change
                    </button>
                  </div>

                  <div className="space-y-5">
                    {examSubjects.map(subject => {
                      const max = maxMarksBySubject[subject]
                      return (
                        <div key={subject} className="border border-gray-100 dark:border-gray-800 rounded-xl p-4">
                          <p className="text-sm font-semibold mb-3" style={{ color: SUBJECT_COLORS[subject] }}>
                            {SUBJECT_LABEL[subject]}
                          </p>
                          {isCBSE ? (
                            <div>
                              <label className="text-xs text-gray-500 dark:text-gray-400">Marks Obtained</label>
                              <input type="number" step="0.5" min="0"
                                value={marks[subject]?.positive_marks ?? 0}
                                onChange={e => setMarks(m => ({ ...m, [subject]: { positive_marks: Number(e.target.value), negative_marks: 0 } }))}
                                className="input mt-1" />
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-medium text-green-600 dark:text-green-400">
                                  +ve Marks{max != null && <span className="text-gray-400 font-normal ml-1">(max {max})</span>}
                                </label>
                                <input type="number" step="0.5" min="0" max={max ?? undefined}
                                  value={marks[subject]?.positive_marks ?? 0}
                                  onChange={e => setMarks(m => ({ ...m, [subject]: { ...m[subject], positive_marks: Number(e.target.value) } }))}
                                  className={`input mt-1 ${max != null && (marks[subject]?.positive_marks ?? 0) > max ? 'border-red-400 dark:border-red-500' : ''}`} />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-red-500 dark:text-red-400">-ve Marks</label>
                                <input type="number" step="0.5" min="0"
                                  value={marks[subject]?.negative_marks ?? 0}
                                  onChange={e => setMarks(m => ({ ...m, [subject]: { ...m[subject], negative_marks: Number(e.target.value) } }))}
                                  className="input mt-1" />
                              </div>
                            </div>
                          )}
                          {!isCBSE && (
                            <p className="text-xs text-gray-400 mt-2">
                              Net = <span className="font-semibold text-gray-700 dark:text-gray-300">
                                {((marks[subject]?.positive_marks ?? 0) - (marks[subject]?.negative_marks ?? 0)).toFixed(1)}
                              </span>{max != null && ` / ${max}`}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {!isCBSE && (
                    <div className="mt-4 p-3 bg-brand-50 dark:bg-brand-950/20 border border-brand-100 dark:border-brand-900 rounded-xl flex justify-between items-center">
                      <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">Total net</span>
                      <span className="text-xl font-black text-brand-600 dark:text-brand-400">
                        {examSubjects.reduce((sum, s) =>
                          sum + (marks[s]?.positive_marks ?? 0) - (marks[s]?.negative_marks ?? 0), 0
                        ).toFixed(1)}
                        {exam.total_max_marks != null && ` / ${exam.total_max_marks}`}
                      </span>
                    </div>
                  )}

                  {saveError && (
                    <div className="mt-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3">
                      <p className="text-sm text-red-600 dark:text-red-400">{saveError}</p>
                    </div>
                  )}
                  <button onClick={handleSave} disabled={addScoresMutation.isPending} className="btn-primary w-full mt-4 py-2.5">
                    {addScoresMutation.isPending ? 'Saving…' : 'Save Marks'}
                  </button>
                </div>
              )}
            </div>

            {/* Students who have marks */}
            <div className="card p-5">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-semibold text-gray-900 dark:text-white">Marks Entered</h2>
                <span className="text-xs bg-brand-100 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded-full font-medium">
                  {results.length} students
                </span>
              </div>
              {loadingResults ? (
                <p className="text-gray-400 text-sm">Loading…</p>
              ) : results.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">No marks entered yet.</p>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                  {results.map(r => (
                    <div key={r.student_id}
                      className="border border-gray-100 dark:border-gray-800 rounded-xl p-3 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <div className="flex justify-between items-start">
                        <div className="flex-1 cursor-pointer"
                          onClick={() => openForStudent(placeholderStudent(r.student_id, r.student_name, exam.grade))}>
                          <div className="flex justify-between">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{r.student_name}</p>
                            <p className="text-sm font-bold text-brand-500">{r.total_net.toFixed(1)}</p>
                          </div>
                          <div className="flex gap-3 mt-1">
                            {r.scores.map(s => (
                              <span key={s.subject} className="text-xs" style={{ color: SUBJECT_COLORS[s.subject] }}>
                                {s.subject.charAt(0)}: {s.net_marks.toFixed(1)}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button onClick={() => { setDeleteStudentId(r.student_id); setDeleteStudentName(r.student_name) }}
                          className="ml-3 text-red-400 hover:text-red-600 shrink-0 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/20">
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Student search modal */}
      {showSearch && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Select Student — {GRADE_LABEL[exam.grade] ?? `Grade ${exam.grade}`}</h2>
            <input autoFocus type="text" placeholder="Search by name…" value={search}
              onChange={e => setSearch(e.target.value)} className="input mb-3" />
            <div className="max-h-64 overflow-y-auto space-y-1">
              {students.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-6">No students in {GRADE_LABEL[exam.grade] ?? `Grade ${exam.grade}`}</p>
              ) : (
                students.map(s => (
                  <button key={s.id} onClick={() => openForStudent(s)}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-brand-50 dark:hover:bg-brand-950/20 text-sm text-gray-800 dark:text-gray-200 transition-colors flex items-center justify-between">
                    <span className="font-medium">{s.name}</span>
                    <span className="flex items-center gap-2">
                      {results.find(r => r.student_id === s.id) && (
                        <span className="flex items-center gap-0.5 text-xs text-green-500 font-medium"><Check size={11} /> done</span>
                      )}
                      <span className="text-xs text-gray-400">#{s.id}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
            <button onClick={() => setShowSearch(false)} className="btn-ghost w-full mt-3">Cancel</button>
          </div>
        </div>
      )}

      {deleteStudentId !== null && (
        <ConfirmDialog
          title="Delete Student Marks"
          message={`Remove all marks for ${deleteStudentName} from this exam? This cannot be undone.`}
          confirmLabel="Delete Marks"
          onConfirm={async () => {
            await deleteScoresMutation.mutateAsync(deleteStudentId)
            if (selectedStudent?.id === deleteStudentId) setSelectedStudent(null)
            setDeleteStudentId(null)
          }}
          onCancel={() => setDeleteStudentId(null)}
        />
      )}

      {confirmDeleteExam && (
        <ConfirmDialog
          title="Delete Exam"
          message={`Delete "${exam.title}"? All ${results.length} student records for this exam will be permanently deleted.`}
          confirmLabel="Delete Exam"
          onConfirm={async () => {
            await deleteExamMutation.mutateAsync(exam.id)
            navigate('/admin/exams')
          }}
          onCancel={() => setConfirmDeleteExam(false)}
        />
      )}
    </div>
  )
}
