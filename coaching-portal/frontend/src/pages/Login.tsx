import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sun, Moon } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { login as loginApi } from '../api/auth'

export default function Login() {
  const [tab, setTab] = useState<'staff' | 'student'>('staff')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  const handleStaffSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await loginApi(username, password)
      login(data.access_token, data.role)
      navigate('/admin/dashboard')
    } catch {
      setError('Invalid username or password')
    } finally {
      setLoading(false)
    }
  }

  const handleStudentSubmit = (e: FormEvent) => {
    e.preventDefault()
    const id = studentId.trim()
    if (!id) return
    navigate(`/student/${id}`)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-brand-400/20 dark:bg-brand-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-brand-300/20 dark:bg-brand-600/10 rounded-full blur-3xl" />
      </div>

      <button onClick={toggle} className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center shadow-sm">
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      <div className="relative w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-2xl font-black mx-auto mb-4 shadow-lg shadow-brand-500/30">
            A
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Actuation <span className="text-brand-500">Academy</span></h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Performance tracking portal</p>
        </div>

        <div className="card p-6 shadow-xl">
          <div className="flex gap-1 mb-5 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
            <button
              onClick={() => setTab('staff')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === 'staff' ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'
              }`}>
              Staff
            </button>
            <button
              onClick={() => setTab('student')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === 'student' ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'
              }`}>
              Student
            </button>
          </div>

          {tab === 'staff' ? (
            <form onSubmit={handleStaffSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Username</label>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                  className="input" placeholder="Enter username" required autoFocus />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  className="input" placeholder="Enter password" required />
              </div>
              {error && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3">
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}
              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 mt-2">
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleStudentSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Student ID</label>
                <input type="number" value={studentId} onChange={e => setStudentId(e.target.value)}
                  className="input" placeholder="Enter your student ID" required autoFocus />
              </div>
              <button type="submit" className="btn-primary w-full py-2.5 mt-2">
                View Profile
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
