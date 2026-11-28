// src/pages/PendingPage.tsx
import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listingsApi } from '@/lib/api'
import { getCategoryLabel, getCategoryIcon } from '@/shared/index'
import { PageHeader } from '@/components/common/StatusBadge'
import Modal from '@/components/common/Modal'

export default function PendingPage() {
  const qc = useQueryClient()
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [action,   setAction]   = useState<'approve' | 'reject' | null>(null)
  const [note,     setNote]     = useState('')
  const [mapId,    setMapId]    = useState<string | null>(null)

  const { data: listings, isLoading } = useQuery({
    queryKey: ['pending'],
    queryFn:  listingsApi.getPending,
    refetchInterval: 30_000,
  })

  const approveMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) => listingsApi.approve(id, note),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['pending'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); closeModal() },
  })

  const rejectMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => listingsApi.reject(id, note),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['pending'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); closeModal() },
  })

  function openModal(id: string, act: 'approve' | 'reject') {
    setReviewId(id); setAction(act); setNote('')
  }
  function closeModal() { setReviewId(null); setAction(null); setNote('') }

  function handleConfirm() {
    if (!reviewId || !action) return
    if (action === 'approve') approveMut.mutate({ id: reviewId, note })
    else rejectMut.mutate({ id: reviewId, note })
  }

  const reviewing = listings?.find(l => l.id === reviewId)
  const mapListing = listings?.find(l => l.id === mapId)
  const isBusy = approveMut.isPending || rejectMut.isPending

  return (
    <div className="p-6 max-w-5xl">
      <PageHeader
        title="⏳ الطلبات المعلّقة"
        subtitle={`${listings?.length ?? 0} طلب ينتظر المراجعة`}
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : listings?.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
          <p className="text-5xl mb-3">🎉</p>
          <p className="font-cairo font-semibold text-gray-600 text-lg">لا توجد طلبات معلّقة</p>
        </div>
      ) : (
        <div className="space-y-3">
          {listings?.map(listing => (
            <div key={listing.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-2xl shrink-0">
                {listing.logoUrl
                  ? <img src={listing.logoUrl} className="w-10 h-10 object-contain rounded-lg" alt="" />
                  : getCategoryIcon(listing.category)
                }
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-cairo font-bold text-gray-800">{listing.name}</h3>
                <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-500 font-ibm">
                  <span>📂 {getCategoryLabel(listing.category)}</span>
                  {listing.state && <span>📍 {listing.state.nameAr}{listing.city ? ` — ${listing.city.nameAr}` : ''}</span>}
                  {listing.phone && <span>📞 {listing.phone}</span>}
                  {listing.address && <span>🏠 {listing.address}</span>}
                  {listing.submittedBy && <span>👤 {listing.submittedBy.name} ({listing.submittedBy.email})</span>}
                  <span>🕐 {new Date(listing.createdAt).toLocaleDateString('ar-SD')}</span>
                </div>
                {/* مواعيد العمل */}
                {listing.schedule && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="text-xs text-gray-500 font-ibm">مواعيد العمل:</span>
                    {listing.schedule.days?.map((d: string) => (
                      <span key={d} className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full border border-teal-100 font-ibm">{d}</span>
                    ))}
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-ibm">
                      {listing.schedule.timeFrom} — {listing.schedule.timeTo}
                    </span>
                  </div>
                )}
                {/* زر الخريطة */}
                {listing.lat && listing.lng && (
                  <button
                    onClick={() => setMapId(listing.id)}
                    className="mt-2 text-xs text-teal-600 hover:text-teal-700 font-cairo flex items-center gap-1 hover:underline"
                  >
                    🗺️ عرض الموقع على الخريطة
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <button onClick={() => openModal(listing.id, 'approve')}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white text-sm font-cairo font-semibold rounded-xl transition-colors">
                  ✅ قبول
                </button>
                <button onClick={() => openModal(listing.id, 'reject')}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-cairo font-semibold rounded-xl transition-colors">
                  ❌ رفض
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── نافذة المراجعة ── */}
      <Modal open={!!reviewId} onClose={closeModal}
        title={action === 'approve' ? '✅ تأكيد القبول' : '❌ تأكيد الرفض'} size="sm">
        {reviewing && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="font-cairo font-bold text-gray-800">{reviewing.name}</p>
              <p className="text-sm text-gray-500 font-ibm mt-1">
                {getCategoryLabel(reviewing.category)} — {reviewing.state?.nameAr}
              </p>
            </div>
            <div>
              <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
                ملاحظة {action === 'reject' ? '(سبب الرفض) *' : '(اختياري)'}
              </label>
              <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
                placeholder={action === 'reject' ? 'أدخل سبب الرفض...' : 'ملاحظة اختيارية...'}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={handleConfirm}
                disabled={isBusy || (action === 'reject' && !note.trim())}
                className={`flex-1 py-2.5 rounded-xl font-cairo font-semibold text-white disabled:opacity-50 transition-colors ${
                  action === 'approve' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
                }`}>
                {isBusy ? 'جاري...' : action === 'approve' ? 'تأكيد القبول' : 'تأكيد الرفض'}
              </button>
              <button onClick={closeModal}
                className="flex-1 py-2.5 rounded-xl font-cairo border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── نافذة الخريطة ── */}
      <Modal open={!!mapId} onClose={() => setMapId(null)}
        title={`📍 موقع: ${mapListing?.name ?? ''}`} size="lg">
        {mapListing && (
          <div>
            <div className="mb-3 text-sm text-gray-500 font-ibm">
              إحداثيات: {mapListing.lat?.toFixed(5)}, {mapListing.lng?.toFixed(5)}
            </div>
            <AdminMapView lat={mapListing.lat!} lng={mapListing.lng!} label={mapListing.name} />
            <a href={`https://maps.google.com/?q=${mapListing.lat},${mapListing.lng}`}
              target="_blank" rel="noreferrer"
              className="block text-center mt-3 text-sm text-teal-600 hover:underline font-ibm">
              🗺️ فتح في خرائط جوجل
            </a>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ── خريطة بسيطة للأدمن ───────────────────────────────
function AdminMapView({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<any>(null)

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return
    import('leaflet').then(L => {
      const map = L.map(mapRef.current!, { center: [lat, lng], zoom: 15 })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
      L.marker([lat, lng]).bindPopup(label).openPopup().addTo(map)
      mapInstance.current = map
    })
    return () => { mapInstance.current?.remove(); mapInstance.current = null }
  }, [lat, lng, label])

  return (
    <div ref={mapRef} className="rounded-xl border border-gray-200 overflow-hidden"
      style={{ height: '340px' }} />
  )
}
