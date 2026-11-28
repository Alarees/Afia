// src/pages/DashboardPage.tsx
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { dashboardApi } from '@/lib/api'
import { getCategoryIcon, getCategoryLabel } from '@/shared/index'
import { StatusBadge, PageHeader } from '@/components/common/StatusBadge'

const StatCard = ({ num, label, color = 'teal', icon }: { num: number; label: string; color?: string; icon: string }) => (
  <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-${color}-50`}>
      {icon}
    </div>
    <div>
      <p className={`font-cairo font-extrabold text-3xl text-${color}-600`}>{num}</p>
      <p className="text-gray-500 font-ibm text-sm mt-0.5">{label}</p>
    </div>
  </div>
)

export default function DashboardPage() {
  const navigate = useNavigate()
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get })

  return (
    <div className="p-6 max-w-6xl">
      <PageHeader title="📊 الإحصائيات" subtitle="نظرة عامة على دليل عافية" />

      {/* البطاقات */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard num={data?.stats.pendingListings  ?? 0} label="طلبات معلّقة"    color="yellow" icon="⏳" />
          <StatCard num={data?.stats.approvedListings ?? 0} label="مراكز مُعتمدة"   color="teal"   icon="✅" />
          <StatCard num={data?.stats.totalPharmacies  ?? 0} label="صيدليات"          color="green"  icon="💊" />
          <StatCard num={data?.stats.activePromotions ?? 0} label="عروض نشطة"        color="purple" icon="📢" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* الطلبات المعلّقة */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-cairo font-bold text-gray-800">⏳ آخر الطلبات المعلّقة</h2>
            <button
              onClick={() => navigate('/pending')}
              className="text-sm text-teal-600 hover:text-teal-700 font-cairo"
            >
              عرض الكل ←
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-5 py-3 flex gap-3">
                  <div className="flex-1 h-4 bg-gray-100 rounded animate-pulse" />
                </div>
              ))
            ) : data?.recentPending.length === 0 ? (
              <p className="px-5 py-8 text-center text-gray-400 font-ibm text-sm">لا توجد طلبات معلّقة 🎉</p>
            ) : (
              data?.recentPending.map(l => (
                <div key={l.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="text-xl">{getCategoryIcon(l.category)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-cairo font-semibold text-gray-800 text-sm truncate">{l.name}</p>
                    <p className="text-xs text-gray-400 font-ibm">
                      {l.state?.nameAr} — {l.submittedBy?.name}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/pending')}
                    className="text-xs text-teal-600 hover:text-teal-700 font-cairo shrink-0"
                  >
                    مراجعة
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* معلومات سريعة */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-cairo font-bold text-gray-800">📋 ملخص النظام</h2>
          </div>
          <div className="p-5 space-y-3">
            {[
              { label: 'إجمالي المراكز والصيدليات', val: data?.stats.totalListings   ?? '—', icon: '🏥' },
              { label: 'إجمالي المستخدمين',         val: data?.stats.totalUsers       ?? '—', icon: '👥' },
              { label: 'الإعلانات النشطة',           val: data?.stats.activePromotions ?? '—', icon: '📢' },
            ].map(({ label, val, icon }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="text-gray-500 font-ibm text-sm flex items-center gap-2">
                  {icon} {label}
                </span>
                <span className="font-cairo font-bold text-gray-800">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
