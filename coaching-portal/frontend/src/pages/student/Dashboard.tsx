import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { BookOpen, KeyRound } from 'lucide-react'
import Navbar from '../../components/Navbar'
import ExamScoreCard from '../../components/ExamScoreCard'
import { useMyProfile, useMyScores, useChangeMyPassword } from '../../hooks/useStudent'

const CATEGORIES = [undefined, 'CBSE', 'JEE_MAIN', 'JEE_ADV'] as const
const CAT_LABELS: Record<string, string> = { CBSE: 'CBSE', JEE_MAIN: 'JEE Main', JEE_ADV: 'JEE Adv' }

export default function StudentDashboard() {
  const [category, setCategory] = useState<string | undefined>()
  const { data: profile, isLoading: loadingProfile } = useMyProfile()
  const { data: scoreGroups = [], isLoading: loadingScores } = useMyScores(category)
  const changePasswordMutation = useChangeMyPassword()

  const [showChangePw, setShowChangePw] = useState(false)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const [pwSuccess, setPwSuccess] = useState(false)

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

  const best = scoreGroups.length ? Math.max(...scoreGroups.map(g => g.total_net)) : null
  const avg = scoreGroups.length ? scoreGroups.reduce((s, g) => s + g.total_net, 0) / scoreGroups.length : null

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* Profile banner */}
        {loadingProfile ? (
          <div className="card h-24 animate-pulse bg-gray-100 dark:bg-gray-800 mb-6" />
        ) : profile && (
          <div className="card p-6 mb-6 bg-gradient-to-r from-brand-500 to-brand-600 text-white border-0">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-black">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <h1 className="text-xl font-bold">{profile.name}</h1>
                <p className="text-brand-100 text-sm mt-0.5">Grade {profile.grade}</p>
              </div>
              <button
                onClick={() => { setShowChangePw(true); setPwForm({ current: '', next: '', confirm: '' }); setPwError(''); setPwSuccess(false) }}
                className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors shrink-0">
                <KeyRound size={13} /> Password
              </button>
              {scoreGroups.length > 0 && (
                <div className="text-right hidden sm:block">
                  <p className="text-xs text-brand-200">Best Score</p>
                  <p className="text-3xl font-black">{best?.toFixed(1)}</p>
                </div>
              )}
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
        )}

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
                  <Line type="monotone" dataKey="Physics" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Chemistry" stroke="#06b6d4" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Mathematics" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Category filter */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {CATEGORIES.map(cat => (
            <button key={String(cat)} onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${category === cat ? 'tab-active' : 'tab-inactive'}`}>
              {cat ? CAT_LABELS[cat] : 'All'}
            </button>
          ))}
        </div>

        {loadingScores ? (
          <p className="text-gray-400 text-sm">Loading…</p>
        ) : scoreGroups.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><BookOpen size={22} /></div>
            <p className="text-gray-400 text-sm">No exam scores yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {scoreGroups.map(g => <ExamScoreCard key={g.exam.id} group={g} />)}
          </div>
        )}
      </div>

      {/* Change password modal */}
      {showChangePw && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card p-6 w-full max-w-sm mx-4 shadow-2xl">
            <div className="flex items-center gap-2 mb-4">
              <KeyRound size={18} className="text-brand-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Change Password</h2>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Current Password</label>
                <input type="password" value={pwForm.current}
                  onChange={e => { setPwForm(f => ({ ...f, current: e.target.value })); setPwError('') }}
                  className="input" placeholder="Enter current password" autoFocus />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">New Password</label>
                <input type="password" value={pwForm.next}
                  onChange={e => { setPwForm(f => ({ ...f, next: e.target.value })); setPwError('') }}
                  className="input" placeholder="Min. 6 characters" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Confirm New Password</label>
                <input type="password" value={pwForm.confirm}
                  onChange={e => { setPwForm(f => ({ ...f, confirm: e.target.value })); setPwError('') }}
                  className="input" placeholder="Repeat new password" />
              </div>
              {pwError && <p className="text-sm text-red-500">{pwError}</p>}
              {pwSuccess && <p className="text-sm text-green-500">Password updated successfully!</p>}
            </div>
            <div className="flex gap-2 pt-4">
              <button
                onClick={async () => {
                  setPwError('')
                  if (!pwForm.current) { setPwError('Enter current password'); return }
                  if (pwForm.next.length < 6) { setPwError('New password min. 6 characters'); return }
                  if (pwForm.next !== pwForm.confirm) { setPwError('Passwords do not match'); return }
                  try {
                    await changePasswordMutation.mutateAsync({ currentPassword: pwForm.current, newPassword: pwForm.next })
                    setPwSuccess(true)
                    setPwForm({ current: '', next: '', confirm: '' })
                    setTimeout(() => { setShowChangePw(false); setPwSuccess(false) }, 1200)
                  } catch (e: any) {
                    setPwError(e?.response?.data?.detail ?? 'Failed to update password')
                  }
                }}
                disabled={changePasswordMutation.isPending}
                className="btn-primary flex-1">
                {changePasswordMutation.isPending ? 'Saving…' : 'Update Password'}
              </button>
              <button onClick={() => { setShowChangePw(false); setPwError('') }} className="btn-ghost flex-1">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
