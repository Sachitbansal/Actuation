import { AlertTriangle, HelpCircle } from 'lucide-react'

interface Props {
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
}

export default function ConfirmDialog({
  title, message, confirmLabel = 'Delete', onConfirm, onCancel, danger = true,
}: Props) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="card p-6 w-full max-w-sm mx-4 shadow-2xl">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-4 ${danger ? 'bg-red-100 dark:bg-red-950/40 text-red-500' : 'bg-brand-100 dark:bg-brand-950/40 text-brand-500'}`}>
          {danger ? <AlertTriangle size={20} /> : <HelpCircle size={20} />}
        </div>
        <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-1">{title}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onConfirm}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold text-white transition-colors ${danger ? 'bg-red-500 hover:bg-red-600' : 'btn-primary'}`}>
            {confirmLabel}
          </button>
          <button onClick={onCancel} className="flex-1 btn-ghost">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
