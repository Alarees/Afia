// src/pages/ListingsAdminPage.tsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listingsApi, geoApi } from '@/lib/api'
import { ListingCategory, CATEGORY_OPTIONS, getCategoryLabel, getCategoryIcon } from '@/shared/index'
import { StatusBadge, PageHeader, ConfirmDialog } from '@/components/common/StatusBadge'
import Table from '@/components/common/Table'

export default function ListingsAdminPage() {
  const qc = useQueryClient()
  const [category, setCategory] = useState('')
  const [stateId,  setStateId]  = useState('')
  const [status,   setStatus]   = useState('')
  const [page,     setPage]     = useState(1)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const { data: states } = useQuery({ queryKey: ['states'], queryFn: geoApi.getStates })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-listings', category, stateId, status, page],
    queryFn:  () => listingsApi.getAdminAll({ category, stateId, status, page }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => listingsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-listings'] }); setDeleteId(null) },
  })

  const listings = data?.data ?? []
  const pagination = data?.pagination

  return (
    <div className="p-6 max-w-6xl">
      <PageHeader
        title="🏥 المراكز والصيدليات"
        subtitle={`${pagination?.total ?? 0} إجمالي`}
      />

      {/* الفلاتر */}
      <div className="flex flex-wrap gap-3 mb-5">
        <select value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm font-ibm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400">
          <option value="">كل الفئات</option>
          {CATEGORY_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
        </select>
        <select value={stateId} onChange={e => { setStateId(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm font-ibm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400">
          <option value="">كل الولايات</option>
          {states?.map(s => <option key={s.id} value={s.id}>{s.nameAr}</option>)}
        </select>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm font-ibm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400">
          <option value="">كل الحالات</option>
          <option value="APPROVED">مقبول</option>
          <option value="PENDING">معلّق</option>
          <option value="REJECTED">مرفوض</option>
        </select>
      </div>

      <Table
        keyField="id"
        loading={isLoading}
        data={listings}
        emptyText="لا توجد مراكز مطابقة"
        columns={[
          {
            key: 'name', header: 'الاسم',
            render: row => (
              <div className="flex items-center gap-2">
                <span className="text-lg">{getCategoryIcon(row.category)}</span>
                <div>
                  <p className="font-cairo font-semibold text-gray-800 text-sm">{row.name}</p>
                  <p className="text-xs text-gray-400 font-ibm">{row.phone ?? '—'}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'category', header: 'الفئة', width: '110px',
            render: row => (
              <span className="text-xs font-cairo bg-teal-50 text-teal-700 px-2 py-1 rounded-full border border-teal-100">
                {getCategoryLabel(row.category)}
              </span>
            ),
          },
          {
            key: 'state', header: 'الولاية', width: '100px',
            render: row => <span className="font-ibm text-sm">{row.state?.nameAr ?? '—'}</span>,
          },
          {
            key: 'status', header: 'الحالة', width: '90px',
            render: row => <StatusBadge status={row.status as any} />,
          },
          {
            key: 'createdAt', header: 'التاريخ', width: '100px',
            render: row => (
              <span className="font-ibm text-xs text-gray-400">
                {new Date(row.createdAt).toLocaleDateString('ar-SD')}
              </span>
            ),
          },
          {
            key: 'actions', header: 'إجراءات', width: '80px',
            render: row => (
              <button
                onClick={() => setDeleteId(row.id)}
                className="text-xs text-red-500 hover:text-red-700 font-cairo px-2 py-1 hover:bg-red-50 rounded-lg transition-colors"
              >
                حذف
              </button>
            ),
          },
        ]}
      />

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-5">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-xl text-sm font-cairo font-semibold transition-colors ${
                p === page
                  ? 'bg-teal-500 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-teal-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        message="هل أنت متأكد من حذف هذا المكان؟ سيُحذف مع جميع عياداته وعروضه."
        danger
        loading={deleteMut.isPending}
        onOk={() => deleteId && deleteMut.mutate(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
