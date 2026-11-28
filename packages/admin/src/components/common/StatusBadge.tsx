// src/components/common/StatusBadge.tsx
type Status = 'PENDING' | 'APPROVED' | 'REJECTED'

const MAP = {
  PENDING:  { label: 'معلّق',  cls: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  APPROVED: { label: 'مقبول',  cls: 'bg-green-100  text-green-800  border-green-200'  },
  REJECTED: { label: 'مرفوض', cls: 'bg-red-100    text-red-800    border-red-200'    },
}

export function StatusBadge({ status }: { status: Status }) {
  const { label, cls } = MAP[status] ?? MAP.PENDING
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-cairo font-semibold border ${cls}`}>
      {label}
    </span>
  )
}

// ── PageHeader ────────────────────────────────────────
interface PageHeaderProps {
  title:    string
  subtitle?: string
  action?:  React.ReactNode
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="font-cairo font-bold text-2xl text-gray-800">{title}</h1>
        {subtitle && <p className="text-gray-400 font-ibm text-sm mt-1">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

// ── ConfirmDialog ─────────────────────────────────────
interface ConfirmProps {
  open:     boolean
  message:  string
  onOk:     () => void
  onCancel: () => void
  loading?: boolean
  danger?:  boolean
}

export function ConfirmDialog({ open, message, onOk, onCancel, loading, danger }: ConfirmProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
        <p className="font-cairo text-gray-800 text-center mb-5">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onOk}
            disabled={loading}
            className={`flex-1 py-2 rounded-xl font-cairo font-semibold text-white transition-colors ${
              danger ? 'bg-red-500 hover:bg-red-600' : 'bg-teal-500 hover:bg-teal-600'
            }`}
          >
            {loading ? '...' : 'تأكيد'}
          </button>
          <button
            onClick={onCancel}
            className="flex-1 py-2 rounded-xl font-cairo font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}
