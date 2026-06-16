import { useState, useMemo } from 'react'
import { Users, Plus } from 'lucide-react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useTeachers, useCreateTeacher, useDeleteTeacher } from '../../hooks/useSuperAdmin'

export default function Teachers() {
  const { data: teachers = [], isLoading } = useTeachers()
  const createMutation = useCreateTeacher()
  const deleteMutation = useDeleteTeacher()

  const [form, setForm] = useState({ name: '', subject: '' })
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null)

  const subjectSuggestions = useMemo(
    () => Array.from(new Set(teachers.map(t => t.subject))).sort(),
    [teachers]
  )

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.subject.trim()) return
    try {
      await createMutation.mutateAsync({ name: form.name.trim(), subject: form.subject.trim() })
      setForm({ name: '', subject: '' })
    } catch {
      setError('Failed to add teacher.')
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Teachers</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">{teachers.length} teacher{teachers.length === 1 ? '' : 's'}</p>

        {/* Add teacher form */}
        <div className="card p-4 sm:p-5 mb-5">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Add Teacher</h2>
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-3">
            <input placeholder="Teacher name" required value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="input flex-1" />
            <input placeholder="Subject" required list="subject-suggestions" value={form.subject}
              onChange={e => setForm({ ...form, subject: e.target.value })}
              className="input flex-1" />
            <datalist id="subject-suggestions">
              {subjectSuggestions.map(s => <option key={s} value={s} />)}
            </datalist>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary inline-flex items-center justify-center gap-1.5 shrink-0">
              <Plus size={16} /> {createMutation.isPending ? 'Adding…' : 'Add'}
            </button>
          </form>
          {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
        </div>

        {/* List */}
        {isLoading ? (
          <p className="text-gray-400 text-sm text-center py-12">Loading…</p>
        ) : teachers.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3 text-gray-400"><Users size={22} /></div>
            <p className="text-gray-500 dark:text-gray-400">No teachers yet.</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {teachers.map(t => (
                <div key={t.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-sm font-black shrink-0">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-white truncate">{t.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{t.subject}</p>
                    </div>
                  </div>
                  <button onClick={() => setDeleteTarget({ id: t.id, name: t.name })}
                    className="text-sm text-red-400 hover:text-red-600 dark:hover:text-red-400 px-3 py-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors font-medium shrink-0">
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="Remove Teacher"
          message={`Remove ${deleteTarget.name}? Students assigned to this teacher will be unassigned.`}
          confirmLabel="Remove"
          onConfirm={async () => {
            await deleteMutation.mutateAsync(deleteTarget.id)
            setDeleteTarget(null)
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}
