// src/components/clinics/FacebookPostModal.tsx
// معاينة وتحرير منشور فيسبوك لعيادة قبل النشر
import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { clinicsApi } from '@/lib/api'
import Modal from '@/components/common/Modal'

interface Props {
  clinicId: string | null
  clinicName?: string
  onClose: () => void
}

const MAX_LEN = 5000

export default function FacebookPostModal({ clinicId, clinicName, onClose }: Props) {
  const qc = useQueryClient()
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const { data: draft, isLoading, isError, error: loadError } = useQuery({
    queryKey: ['clinic-fb-draft', clinicId],
    queryFn: () => clinicsApi.facebookDraft(clinicId!),
    enabled: !!clinicId,
    staleTime: 0,
  })

  // تعبئة النص بالمسودة الافتراضية عند وصولها
  useEffect(() => {
    if (draft?.message) setMessage(draft.message)
  }, [draft?.message])

  useEffect(() => {
    if (!clinicId) { setError(null); setDone(null) }
  }, [clinicId])

  const publishMut = useMutation({
    mutationFn: () => clinicsApi.facebookPublish(clinicId!, message),
    onSuccess: (res: any) => {
      setError(null)
      setDone(res?.message ?? 'تم النشر')
      qc.invalidateQueries({ queryKey: ['all-clinics'] })
      qc.invalidateQueries({ queryKey: ['clinic-fb-draft', clinicId] })
    },
    onError: (err: any) => setError(err?.message ?? 'تعذّر النشر، حاول مرة أخرى'),
  })

  const alreadyPosted = !!draft?.alreadyPosted || !!done
  const notConfigured = draft && !draft.fbConfigured
  const tooLong = message.length > MAX_LEN
  const canPublish =
    !!draft && !alreadyPosted && !notConfigured && message.trim().length > 0 && !tooLong && !publishMut.isPending

  return (
    <Modal open={!!clinicId} onClose={onClose} title={`معاينة منشور فيسبوك${clinicName ? ` — ${clinicName}` : ''}`} size="lg">
      {isLoading && <div className="h-64 bg-gray-100 rounded-2xl animate-pulse" />}

      {isError && (
        <p className="text-sm text-red-600 font-ibm">
          تعذّر تحميل المعاينة: {(loadError as any)?.message ?? 'خطأ غير معروف'}
        </p>
      )}

      {draft && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* ── التحرير ── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-cairo font-semibold text-gray-700 text-sm">نص المنشور</label>
              <button
                type="button"
                onClick={() => setMessage(draft.message)}
                disabled={alreadyPosted}
                className="text-xs text-teal-700 hover:text-teal-900 font-cairo disabled:opacity-40"
              >
                ↺ استعادة النص الافتراضي
              </button>
            </div>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={14}
              dir="rtl"
              disabled={alreadyPosted}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-ibm leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-400 disabled:bg-gray-50"
            />
            <div className={`text-xs font-ibm text-left ${tooLong ? 'text-red-600' : 'text-gray-400'}`}>
              {message.length} / {MAX_LEN}
            </div>
            <p className="text-xs text-gray-400 font-ibm">
              المواعيد والأطباء مأخوذة من بيانات العيادة. يمكنك تعديل النص بحرية قبل النشر.
            </p>
          </div>

          {/* ── المعاينة ── */}
          <div>
            <label className="block font-cairo font-semibold text-gray-700 text-sm mb-2">معاينة</label>
            <div className="border border-gray-200 rounded-2xl bg-white overflow-hidden shadow-sm">
              <div className="flex items-center gap-2 px-4 pt-3">
                <div className="w-9 h-9 rounded-full bg-teal-600 text-white flex items-center justify-center font-cairo font-bold text-sm">ع</div>
                <div>
                  <p className="text-sm font-cairo font-semibold text-gray-800">عافية</p>
                  <p className="text-[11px] text-gray-400 font-ibm">الآن · 🌐</p>
                </div>
              </div>
              <p dir="rtl" className="px-4 py-3 text-sm font-ibm text-gray-800 whitespace-pre-wrap break-words leading-relaxed max-h-64 overflow-y-auto">
                {message || <span className="text-gray-400">لا يوجد نص</span>}
              </p>
              {draft.imageUrl ? (
                <img src={draft.imageUrl} alt={draft.listingName} className="w-full max-h-72 object-contain bg-gray-50 border-t border-gray-100" />
              ) : (
                <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-500 font-ibm break-all">{draft.link}</div>
              )}
            </div>
            {!draft.imageUrl && (
              <p className="text-xs text-amber-600 font-ibm mt-2">لا يوجد شعار لهذا المركز، سيُنشر المنشور كرابط بدون صورة.</p>
            )}
          </div>
        </div>
      )}

      {/* ── حالات خاصة ── */}
      {notConfigured && (
        <p className="mt-4 text-sm text-red-600 font-ibm">
          النشر على فيسبوك غير مُفعّل على الخادم (FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN).
        </p>
      )}
      {alreadyPosted && (
        <p className="mt-4 text-sm text-green-700 font-ibm">
          ✓ تم نشر منشور لهذه العيادة{draft?.fbPostedAt ? ` بتاريخ ${new Date(draft.fbPostedAt).toLocaleString('ar-SD')}` : ''}.
        </p>
      )}
      {done && <p className="mt-4 text-sm text-green-700 font-cairo font-semibold">{done}</p>}
      {error && <p className="mt-4 text-sm text-red-600 font-ibm">{error}</p>}

      {/* ── الأزرار ── */}
      <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-400 font-ibm">النشر فوري على صفحة فيسبوك عند الضغط على الزر.</p>
        <div className="flex gap-2">
          <button onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-cairo border border-gray-200 text-gray-600 hover:bg-gray-50">
            {done ? 'إغلاق' : 'إلغاء'}
          </button>
          {!alreadyPosted && (
            <button onClick={() => publishMut.mutate()} disabled={!canPublish}
              className="px-5 py-2 rounded-xl text-sm font-cairo font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors">
              {publishMut.isPending ? 'جارٍ النشر...' : '📘 نشر على فيسبوك'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
