import { useParams } from 'react-router-dom'
import { Link2Off, BookOpen } from 'lucide-react'
import ExamScoreCard from '../components/ExamScoreCard'
import { useSharedProfile } from '../hooks/useShare'

export default function Share() {
  const { token } = useParams<{ token: string }>()
  const { data, isLoading, error } = useSharedProfile(token!)

  if (isLoading) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Loading…</p>
    </div>
  )

  if (error || !data) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-3 text-red-400"><Link2Off size={26} /></div>
        <p className="text-red-500 font-medium">Invalid or expired share link.</p>
      </div>
    </div>
  )

  const { student, scores } = data

  const best = scores.length ? Math.max(...scores.map(g => g.total_net)) : null
  const avg = scores.length ? scores.reduce((s, g) => s + g.total_net, 0) / scores.length : null

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Mini header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-3 flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-black">A</div>
        <span className="font-bold text-gray-900 dark:text-white">Actuation<span className="text-brand-500"> Academy</span></span>
        <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">• Shared Profile</span>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Profile card */}
        <div className="card p-6 mb-6 bg-gradient-to-r from-brand-500 to-brand-600 text-white border-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-black">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold">{student.name}</h1>
              <p className="text-brand-100 text-sm">Grade {student.grade}</p>
            </div>
          </div>
          {scores.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-white/20">
              <div className="text-center">
                <p className="text-2xl font-black">{scores.length}</p>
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

        <div className="space-y-4">
          {scores.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><BookOpen size={22} /></div>
              <p className="text-gray-400">No scores available yet.</p>
            </div>
          ) : (
            scores.map(g => <ExamScoreCard key={g.exam.id} group={g} />)
          )}
        </div>
      </div>
    </div>
  )
}
