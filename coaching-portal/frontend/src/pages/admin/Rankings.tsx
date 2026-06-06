import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Trophy } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { useExams, useAdminRankings } from '../../hooks/useAdmin'
import type { RankingEntryAdmin } from '../../types'

const GRADES = [8, 9, 10, 11, 12]

export default function AdminRankings() {
  const [selectedExam, setSelectedExam] = useState<number>(0)
  const [selectedGrade, setSelectedGrade] = useState<number | undefined>()
  const { data: exams = [] } = useExams()
  const { data: rankings = [], isLoading } = useAdminRankings(selectedExam, selectedGrade)

  const chartData = rankings.slice(0, 15).map(r => ({
    name: r.name.split(' ')[0],
    Phy: r.physics,
    Chem: r.chemistry,
    Math: r.mathematics,
  }))

  const avg = (key: keyof RankingEntryAdmin) =>
    rankings.length
      ? (rankings.reduce((s, r) => s + (r[key] as number), 0) / rankings.length).toFixed(1)
      : '—'

  const rankColors = [
    'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-700 dark:text-yellow-400 ring-1 ring-yellow-300 dark:ring-yellow-700',
    'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700',
    'bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 ring-1 ring-orange-200 dark:ring-orange-700',
  ]

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-5">Rankings</h1>

        {/* Controls */}
        <div className="card p-4 mb-5 space-y-3">
          <select value={selectedExam} onChange={e => setSelectedExam(Number(e.target.value))}
            className="input w-full">
            <option value={0}>Select Exam</option>
            {exams.map(ex => <option key={ex.id} value={ex.id}>{ex.title} ({ex.category})</option>)}
          </select>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setSelectedGrade(undefined)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${selectedGrade === undefined ? 'tab-active' : 'tab-inactive'}`}>
              All
            </button>
            {GRADES.map(g => (
              <button key={g} onClick={() => setSelectedGrade(g)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${selectedGrade === g ? 'tab-active' : 'tab-inactive'}`}>
                G{g}
              </button>
            ))}
          </div>
        </div>

        {!selectedExam ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><Trophy size={22} /></div>
            <p className="text-gray-500 dark:text-gray-400">Select an exam to view rankings.</p>
          </div>
        ) : isLoading ? (
          <p className="text-gray-400 text-sm text-center py-12">Loading…</p>
        ) : rankings.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">No results for this exam/grade.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Top 3 podium */}
            {rankings.length >= 3 && (
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {rankings.slice(0, 3).map((r, i) => (
                  <div key={r.student_id}
                    className={`card p-3 sm:p-4 text-center ${i === 0 ? 'ring-2 ring-brand-400' : ''}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black mx-auto mb-2 ${rankColors[i]}`}>{i + 1}</div>
                    <p className="font-bold text-gray-900 dark:text-white text-xs sm:text-sm leading-tight line-clamp-2">{r.name}</p>
                    <p className="text-lg sm:text-xl font-black text-brand-500 mt-1">{r.total.toFixed(1)}</p>
                    <div className="hidden sm:flex justify-center gap-2 mt-1.5">
                      <span className="text-xs text-indigo-500">{r.physics.toFixed(0)}</span>
                      <span className="text-xs text-cyan-500">{r.chemistry.toFixed(0)}</span>
                      <span className="text-xs text-amber-500">{r.mathematics.toFixed(0)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Chart */}
            <div className="card p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Score Distribution (Top 15)</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} barGap={2} margin={{ left: -10 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'currentColor' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Phy" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Chem" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Math" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Full table */}
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[480px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                      <th className="text-left px-3 sm:px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Rank</th>
                      <th className="text-left px-3 sm:px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Name</th>
                      <th className="text-left px-3 sm:px-4 py-3 text-xs font-semibold text-indigo-400 uppercase tracking-wide">Phy</th>
                      <th className="text-left px-3 sm:px-4 py-3 text-xs font-semibold text-cyan-400 uppercase tracking-wide">Chem</th>
                      <th className="text-left px-3 sm:px-4 py-3 text-xs font-semibold text-amber-400 uppercase tracking-wide">Math</th>
                      <th className="text-left px-3 sm:px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankings.map(r => (
                      <tr key={r.student_id} className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <td className="px-3 sm:px-4 py-3 font-black text-brand-500">#{r.rank}</td>
                        <td className="px-3 sm:px-4 py-3 font-semibold text-gray-900 dark:text-white">{r.name}</td>
                        <td className="px-3 sm:px-4 py-3 text-indigo-500 font-medium">{r.physics.toFixed(1)}</td>
                        <td className="px-3 sm:px-4 py-3 text-cyan-500 font-medium">{r.chemistry.toFixed(1)}</td>
                        <td className="px-3 sm:px-4 py-3 text-amber-500 font-medium">{r.mathematics.toFixed(1)}</td>
                        <td className="px-3 sm:px-4 py-3 font-bold text-gray-900 dark:text-white">{r.total.toFixed(1)}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/30">
                      <td className="px-3 sm:px-4 py-3 text-xs text-gray-500 dark:text-gray-400 font-semibold" colSpan={2}>Avg</td>
                      <td className="px-3 sm:px-4 py-3 text-xs text-indigo-500 font-semibold">{avg('physics')}</td>
                      <td className="px-3 sm:px-4 py-3 text-xs text-cyan-500 font-semibold">{avg('chemistry')}</td>
                      <td className="px-3 sm:px-4 py-3 text-xs text-amber-500 font-semibold">{avg('mathematics')}</td>
                      <td className="px-3 sm:px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300">{avg('total')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
