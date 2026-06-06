import { useState } from 'react'
import { Trophy } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { useStudentRankings, useStudentExams } from '../../hooks/useStudent'
import { useAuth } from '../../contexts/AuthContext'

export default function StudentRankings() {
  const [selectedExam, setSelectedExam] = useState<number>(0)
  const { data: exams = [] } = useStudentExams()
  const { data: rankings = [], isLoading } = useStudentRankings(selectedExam)
  const { studentId } = useAuth()

  const rankColors = [
    'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-700 dark:text-yellow-400 ring-1 ring-yellow-300 dark:ring-yellow-700',
    'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700',
    'bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 ring-1 ring-orange-200 dark:ring-orange-700',
  ]

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leaderboard</h1>
        </div>

        <div className="card p-4 mb-6">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Select Exam</label>
          <select value={selectedExam} onChange={e => setSelectedExam(Number(e.target.value))} className="input">
            <option value={0}>— Pick an exam —</option>
            {exams.map(ex => <option key={ex.id} value={ex.id}>{ex.title} ({ex.category})</option>)}
          </select>
        </div>

        {!selectedExam ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><Trophy size={22} /></div>
            <p className="text-gray-500 dark:text-gray-400">Select an exam to see rankings.</p>
          </div>
        ) : isLoading ? (
          <p className="text-gray-400 text-sm text-center py-12">Loading…</p>
        ) : rankings.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">No rankings available.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Top 3 */}
            {rankings.length >= 3 && (
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {rankings.slice(0, 3).map((r, i) => (
                  <div key={r.student_id}
                    className={`card p-3 sm:p-4 text-center ${r.student_id === studentId ? 'ring-2 ring-brand-400' : ''} ${i === 0 ? 'ring-2 ring-yellow-400' : ''}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black mx-auto mb-2 ${rankColors[i]}`}>{i + 1}</div>
                    <p className={`font-bold text-xs sm:text-sm leading-tight line-clamp-2 ${r.student_id === studentId ? 'text-brand-600 dark:text-brand-400' : 'text-gray-900 dark:text-white'}`}>
                      {r.name}
                    </p>
                    <p className="text-lg sm:text-xl font-black text-brand-500 mt-1">{r.total.toFixed(1)}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Full table */}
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
          </div>
        )}
      </div>
    </div>
  )
}
