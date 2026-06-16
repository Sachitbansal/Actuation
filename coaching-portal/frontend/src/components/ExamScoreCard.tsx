import type { ExamScoreGroup } from '../types'
import { CATEGORY_LABEL } from '../types'

interface Props {
  group: ExamScoreGroup
  showEditButton?: boolean
  onEdit?: (group: ExamScoreGroup) => void
}

const SUBJECT_COLORS: Record<string, string> = {
  PHYSICS: 'text-indigo-500 dark:text-indigo-400',
  CHEMISTRY: 'text-cyan-500 dark:text-cyan-400',
  MATHEMATICS: 'text-amber-500 dark:text-amber-400',
  BIOLOGY: 'text-emerald-500 dark:text-emerald-400',
  SCIENCE: 'text-violet-500 dark:text-violet-400',
}

const SUBJECT_BG: Record<string, string> = {
  PHYSICS: 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900',
  CHEMISTRY: 'bg-cyan-50 dark:bg-cyan-950/30 border-cyan-100 dark:border-cyan-900',
  MATHEMATICS: 'bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900',
  BIOLOGY: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900',
  SCIENCE: 'bg-violet-50 dark:bg-violet-950/30 border-violet-100 dark:border-violet-900',
}

const SUBJECT_LABELS: Record<string, string> = {
  PHYSICS: 'Physics',
  CHEMISTRY: 'Chemistry',
  MATHEMATICS: 'Maths',
  BIOLOGY: 'Biology',
  SCIENCE: 'Science',
}

export default function ExamScoreCard({ group, showEditButton, onEdit }: Props) {
  return (
    <div className="card p-4 sm:p-5 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 min-w-0 pr-3">
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base leading-tight">{group.exam.title}</h3>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400">
              {CATEGORY_LABEL[group.exam.category as keyof typeof CATEGORY_LABEL] ?? group.exam.category}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {new Date(group.exam.exam_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <p className="text-xl sm:text-2xl font-black text-brand-500">{group.total_net.toFixed(1)}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">total</p>
          </div>
          {showEditButton && onEdit && (
            <button onClick={() => onEdit(group)}
              className="btn-ghost text-xs px-2 py-1">
              Edit
            </button>
          )}
        </div>
      </div>
      <div className={`grid gap-2 ${group.scores.length <= 1 ? 'grid-cols-1' : group.scores.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {group.scores.map(s => (
          <div key={s.subject} className={`rounded-xl p-2.5 sm:p-3 border ${SUBJECT_BG[s.subject]}`}>
            <p className={`text-xs font-semibold mb-1 ${SUBJECT_COLORS[s.subject]}`}>
              {SUBJECT_LABELS[s.subject]}
            </p>
            <p className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              {s.net_marks.toFixed(1)}{s.max_marks != null && <span className="text-xs font-normal text-gray-400 dark:text-gray-500"> / {s.max_marks}</span>}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">+{s.positive_marks} / -{s.negative_marks}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
