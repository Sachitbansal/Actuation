import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { BookOpen, Trophy, UserX, Sun, Moon } from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'
import ExamScoreCard from '../../components/ExamScoreCard'
import { usePublicStudent, usePublicExams, usePublicRankings } from '../../hooks/usePublic'
import { CATEGORY_LABEL, GRADE_LABEL, type Category } from '../../types'

const CATEGORIES = [undefined, 'CBSE', 'JEE_MAIN', 'JEE_ADV', 'NEET'] as const

const SUBJECT_LINE_COLORS: Record<string, string> = {
  Physics: '#6366f1',
  Chemistry: '#06b6d4',
  Mathematics: '#f59e0b',
  Biology: '#10b981',
  Science: '#8b5cf6',
}

export default function PublicStudentProfile() {
  const { id } = useParams<{ id: string }>()
  const studentId = Number(id)
  const { theme, toggle } = useTheme()
  const [category, setCategory] = useState<Category | undefined>()
  const [selectedExam, setSelectedExam] = useState<number>(0)

  const { data, isLoading, error } = usePublicStudent(studentId)
  const { data: exams = [] } = usePublicExams(studentId)
  const { data: rankings = [], isLoading: loadingRankings } = usePublicRankings(studentId, selectedExam)

  if (isLoading) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Loading…</p>
    </div>
  )

  if (error || !data) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-3 text-red-400"><UserX size={26} /></div>
        <p className="text-red-500 font-medium">Student not found.</p>
      </div>
    </div>
  )

  const { student, scores } = data
  const scoreGroups = category ? scores.filter(g => g.exam.category === category) : scores

  const best = scoreGroups.length ? Math.max(...scoreGroups.map(g => g.total_net)) : null
  const avg = scoreGroups.length ? scoreGroups.reduce((s, g) => s + g.total_net, 0) / scoreGroups.length : null

  const totalOverTime = [...scoreGroups].reverse().map(g => ({
    name: g.exam.title.length > 14 ? g.exam.title.slice(0, 14) + '…' : g.exam.title,
    Total: parseFloat(g.total_net.toFixed(1)),
  }))

  const subjectOverTime = [...scoreGroups].reverse().map(g => {
    const row: Record<string, string | number> = {
      name: g.exam.title.length > 14 ? g.exam.title.slice(0, 14) + '…' : g.exam.title,
    }
    for (const s of g.scores) {
      row[s.subject.charAt(0) + s.subject.slice(1).toLowerCase()] = parseFloat(s.net_marks.toFixed(1))
    }
    return row
  })

  const subjectKeys = Array.from(new Set(scoreGroups.flatMap(g => g.scores.map(s => s.subject.charAt(0) + s.subject.slice(1).toLowerCase()))))

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Mini header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-black">A</div>
          <span className="font-bold text-gray-900 dark:text-white">Actuation<span className="text-brand-500"> Academy</span></span>
          <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">• Student Profile</span>
        </div>
        <button onClick={toggle}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Profile card */}
        <div className="card p-6 mb-6 bg-gradient-to-r from-brand-500 to-brand-600 text-white border-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-black">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold">{student.name}</h1>
              <p className="text-brand-100 text-sm">
                {GRADE_LABEL[student.grade] ?? `Grade ${student.grade}`}
                {student.teacher_name && <span> • {student.teacher_name}</span>}
              </p>
            </div>
          </div>
          {scoreGroups.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-white/20">
              <div className="text-center">
                <p className="text-2xl font-black">{scoreGroups.length}</p>
                <p className="text-xs text-brand-200">Exams</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-black">{best?.toFixed(1)}</p>
                <p className="text-xs text-brand-200">Best</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-black">{avg?.toFixed(1)}</p>
                <p className="text-xs text-brand-200">Average</p>
              </div>
            </div>
          )}
        </div>

        {/* Charts */}
        {scoreGroups.length >= 2 && (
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

        {scoreGroups.length === 0 ? (
          <div className="card p-12 text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><BookOpen size={22} /></div>
            <p className="text-gray-400 text-sm">No exam scores yet.</p>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            {scoreGroups.map(g => <ExamScoreCard key={g.exam.id} group={g} />)}
          </div>
        )}

        {/* Ranking */}
        <div className="card p-4 mb-6">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Trophy size={16} className="text-brand-500" /> Grade Ranking</h2>
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Select Exam</label>
          <select value={selectedExam} onChange={e => setSelectedExam(Number(e.target.value))} className="input">
            <option value={0}>— Pick an exam —</option>
            {exams.map(ex => <option key={ex.id} value={ex.id}>{ex.title} ({CATEGORY_LABEL[ex.category]})</option>)}
          </select>
        </div>

        {selectedExam !== 0 && (
          loadingRankings ? (
            <p className="text-gray-400 text-sm text-center py-12">Loading…</p>
          ) : rankings.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="text-gray-500 dark:text-gray-400">No rankings available.</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[300px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                      {['Rank', 'Name', 'Total'].map(h => (
                        <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rankings.map(r => (
                      <tr key={r.student_id}
                        className={`border-t border-gray-100 dark:border-gray-800 transition-colors ${
                          r.student_id === studentId
                            ? 'bg-brand-50 dark:bg-brand-950/20'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                        }`}>
                        <td className="px-5 py-3 font-black text-brand-500">#{r.rank}</td>
                        <td className="px-5 py-3">
                          <span className={`font-semibold ${r.student_id === studentId ? 'text-brand-700 dark:text-brand-300' : 'text-gray-900 dark:text-white'}`}>
                            {r.name}
                          </span>
                          {r.student_id === studentId && (
                            <span className="ml-2 text-xs bg-brand-100 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 px-1.5 py-0.5 rounded-full">You</span>
                          )}
                        </td>
                        <td className="px-5 py-3 font-bold text-gray-900 dark:text-white">{r.total.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  )
}
