// src/pages/PromotionsAdminPage.tsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { promotionsApi, listingsApi } from '@/lib/api'
import { PromotionType } from '@/shared/index'
import { PageHeader, ConfirmDialog } from '@/components/common/StatusBadge'
import Modal from '@/components/common/Modal'

export default function PromotionsAdminPage() {
  const qc = useQueryClient()
  const [modal,    setModal]    = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [listingSearch, setListingSearch] = useState('')
  const [form, setForm] = useState({
    listingId:   '',
    listingName: '',
    title:       '',
    description: '',
    type:        PromotionType.FREE as PromotionType,
    startDate:   '',
    endDate:     '',
  })

  const { data: promos, isLoading } = useQuery({
    queryKey: ['promotions'],
    queryFn:  promotionsApi.getAll,
  })

  const { data: listings } = useQuery({
    queryKey: ['listings-promo-search', listingSearch],
    queryFn:  () => listingsApi.getAll({ search: listingSearch }),
    enabled:  listingSearch.length > 1,
  })

  const createMut = useMutation({
    mutationFn: () => promotionsApi.create({
      listingId:   form.listingId,
      title:       form.title,
      description: form.description || undefined,
      type:        form.type,
      startDate:   form.startDate || undefined,
      endDate:     form.endDate   || undefined,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['promotions'] }); closeModal() },
  })

  const toggleMut = useMutation({
    mutationFn: (id: string) => promotionsApi.toggle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => promotionsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['promotions'] }); setDeleteId(null) },
  })

  function closeModal() {
    setModal(false)
    setForm({ listingId: '', listingName: '', title: '', description: '', type: PromotionType.FREE, startDate: '', endDate: '' })
    setListingSearch('')
  }

  const field = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  return (
    <div className="p-6 max-w-5xl">
      <PageHeader
        title="📢 العروض والإعلانات"
        subtitle={`${promos?.length ?? 0} عرض`}
        action={
          <button onClick={() => setModal(true)}
            className="bg-teal-500 hover:bg-teal-600 text-white text-sm font-cairo font-semibold px-4 py-2.5 rounded-xl transition-colors">
            + إضافة عرض
          </button>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : !promos || promos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
          <p className="text-4xl mb-2">📢</p>
          <p className="font-cairo text-gray-500">لا توجد عروض بعد</p>
        </div>
      ) : (
        <div className="space-y-3">
          {promos.map(promo => (
            <div key={promo.id} className={`bg-white rounded-2xl border p-5 flex items-center gap-4 ${
              promo.isActive ? 'border-gray-200' : 'border-gray-100 opacity-60'
            }`}>
              {/* نوع العرض */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                promo.type === 'PAID' ? 'bg-yellow-50' : 'bg-teal-50'
              }`}>
                {promo.type === 'PAID' ? '⭐' : '📋'}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-cairo font-bold text-gray-800 text-sm">{promo.title}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-cairo font-semibold ${
                    promo.type === 'PAID'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-teal-100 text-teal-800'
                  }`}>
                    {promo.type === 'PAID' ? 'مدفوع' : 'مجاني'}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-cairo ${
                    promo.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {promo.isActive ? 'نشط' : 'موقوف'}
                  </span>
                </div>
                <p className="text-xs text-gray-500 font-ibm mt-0.5">
                  🏥 {promo.listing?.name}
                  {promo.endDate && ` — ينتهي: ${new Date(promo.endDate).toLocaleDateString('ar-SD')}`}
                </p>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => toggleMut.mutate(promo.id)}
                  disabled={toggleMut.isPending}
                  className={`text-xs font-cairo font-semibold px-3 py-1.5 rounded-xl border transition-colors ${
                    promo.isActive
                      ? 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      : 'border-teal-200 text-teal-600 hover:bg-teal-50'
                  }`}
                >
                  {promo.isActive ? 'إيقاف' : 'تفعيل'}
                </button>
                <button
                  onClick={() => setDeleteId(promo.id)}
                  className="text-xs font-cairo text-red-500 hover:text-red-700 px-3 py-1.5 rounded-xl hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* نافذة إضافة عرض */}
      <Modal open={modal} onClose={closeModal} title="إضافة عرض جديد" size="md">
        <div className="space-y-4">

          {/* اختيار المكان */}
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
              المكان <span className="text-red-400">*</span>
            </label>
            {form.listingId ? (
              <div className="flex items-center justify-between bg-teal-50 rounded-xl px-4 py-2.5">
                <span className="text-sm font-cairo text-teal-700 font-semibold">{form.listingName}</span>
                <button onClick={() => setForm(f => ({ ...f, listingId: '', listingName: '' }))}
                  className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
              </div>
            ) : (
              <>
                <input value={listingSearch} onChange={e => setListingSearch(e.target.value)}
                  placeholder="ابحث باسم المكان..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                {listings?.data && listingSearch.length > 1 && (
                  <div className="mt-1 border border-gray-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                    {listings.data.map(l => (
                      <button key={l.id}
                        onClick={() => { setForm(f => ({ ...f, listingId: l.id, listingName: l.name })); setListingSearch('') }}
                        className="w-full text-right px-4 py-2.5 text-sm font-cairo hover:bg-teal-50 border-b border-gray-100 last:border-0 transition-colors">
                        {l.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
              عنوان العرض <span className="text-red-400">*</span>
            </label>
            <input value={form.title} onChange={field('title')} placeholder="مثال: خصم 20% على الكشف العام"
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" />
          </div>

          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">الوصف</label>
            <textarea value={form.description} onChange={field('description')} rows={2}
              placeholder="تفاصيل العرض..."
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
          </div>

          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-2">نوع العرض</label>
            <div className="flex gap-3">
              {[
                { value: PromotionType.FREE, label: '📋 مجاني', desc: 'يظهر في قسم العروض العادي' },
                { value: PromotionType.PAID, label: '⭐ مدفوع', desc: 'يظهر في البانر المميز بالرئيسية' },
              ].map(({ value, label, desc }) => (
                <button key={value} type="button" onClick={() => setForm(f => ({ ...f, type: value }))}
                  className={`flex-1 p-3 rounded-xl border-2 text-right transition-all ${
                    form.type === value ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-teal-200'
                  }`}>
                  <p className="font-cairo font-semibold text-sm text-gray-800">{label}</p>
                  <p className="text-xs text-gray-400 font-ibm mt-0.5">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">تاريخ البدء</label>
              <input type="date" value={form.startDate} onChange={field('startDate')}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" dir="ltr" />
            </div>
            <div>
              <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">تاريخ الانتهاء</label>
              <input type="date" value={form.endDate} onChange={field('endDate')}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" dir="ltr" />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => createMut.mutate()}
              disabled={!form.listingId || !form.title || createMut.isPending}
              className="flex-1 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white font-cairo font-semibold py-2.5 rounded-xl transition-colors">
              {createMut.isPending ? 'جاري...' : 'إضافة العرض'}
            </button>
            <button onClick={closeModal}
              className="flex-1 border border-gray-200 text-gray-600 font-cairo py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
              إلغاء
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        message="هل أنت متأكد من حذف هذا العرض؟"
        danger
        loading={deleteMut.isPending}
        onOk={() => deleteId && deleteMut.mutate(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
