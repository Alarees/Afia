// src/pages/ClinicsAdminPage.tsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { clinicsApi, clinicsAllApi, doctorsApi, listingsApi } from '@/lib/api'
import { MedicalSpecialty, SPECIALTY_OPTIONS, WEEK_DAYS, getSpecialtyLabel, getSpecialtyIcon, getCategoryIcon } from '@/shared/index'
import { PageHeader, ConfirmDialog } from '@/components/common/StatusBadge'
import Modal from '@/components/common/Modal'
import FacebookPostModal from '@/components/clinics/FacebookPostModal'

type Tab = 'list' | 'add'
type Schedule = { days: string[]; timeFrom: string; timeTo: string }

export default function ClinicsAdminPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('list')

  // ── فلاتر القائمة ──────────────────────────────────────
  const [filterSpec, setFilterSpec] = useState('')

  // ── إضافة عيادة ────────────────────────────────────────
  const [listingSearch,    setListingSearch]    = useState('')
  const [selectedListing,  setSelectedListing]  = useState<{ id: string; name: string } | null>(null)
  const [clinicName,       setClinicName]       = useState('')
  const [clinicSpec,       setClinicSpec]       = useState<MedicalSpecialty>(MedicalSpecialty.GENERAL)

  // ── إضافة طبيب ─────────────────────────────────────────
  const [addDoctorClinicId, setAddDoctorClinicId] = useState<string | null>(null)
  const [selectedDoctorId,  setSelectedDoctorId]  = useState('')
  const [schedule, setSchedule] = useState<Schedule>({ days: [], timeFrom: '08:00', timeTo: '14:00' })

  // ── تعديل مواعيد ────────────────────────────────────────
  const [editSchedule, setEditSchedule] = useState<{ clinicId: string; doctorId: string; schedule: Schedule } | null>(null)

  // ── نشر فيسبوك ─────────────────────────────────────────
  const [fbClinic, setFbClinic] = useState<{ id: string; name: string } | null>(null)

  // ── حذف ─────────────────────────────────────────────────
  const [deleteClinicId, setDeleteClinicId] = useState<string | null>(null)
  const [removeDoctorKey, setRemoveDoctorKey] = useState<{ clinicId: string; doctorId: string } | null>(null)

  // ── Queries ───────────────────────────────────────────
  const { data: allClinics, isLoading: clinicsLoading } = useQuery({
    queryKey: ['all-clinics', filterSpec],
    queryFn:  () => clinicsAllApi.getAll(filterSpec ? { specialty: filterSpec } : {}),
  })

  const { data: listings } = useQuery({
    queryKey: ['listings-search', listingSearch],
    queryFn:  () => listingsApi.getAll({ search: listingSearch }),
    enabled:  listingSearch.length > 1,
  })

  const { data: doctors } = useQuery({
    queryKey: ['doctors-all'],
    queryFn:  () => doctorsApi.getAll(),
  })

  // ── Mutations ─────────────────────────────────────────
  const createClinicMut = useMutation({
    mutationFn: () => clinicsApi.create({
      listingId: selectedListing!.id,
      name: clinicName,
      specialty: clinicSpec,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['all-clinics'] })
      setListingSearch(''); setSelectedListing(null)
      setClinicName(''); setClinicSpec(MedicalSpecialty.GENERAL)
      setTab('list')
    },
  })

  const deleteClinicMut = useMutation({
    mutationFn: (id: string) => clinicsApi.delete(id),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['all-clinics'] }); setDeleteClinicId(null) },
  })

  const addDoctorMut = useMutation({
    mutationFn: () => clinicsApi.addDoctor(addDoctorClinicId!, selectedDoctorId, schedule),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['all-clinics'] })
      setAddDoctorClinicId(null); setSelectedDoctorId('')
      setSchedule({ days: [], timeFrom: '08:00', timeTo: '14:00' })
    },
  })

  const updateScheduleMut = useMutation({
    mutationFn: () => clinicsApi.updateDoctorSchedule(
      editSchedule!.clinicId, editSchedule!.doctorId, editSchedule!.schedule
    ),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['all-clinics'] }); setEditSchedule(null) },
  })

  const removeDoctorMut = useMutation({
    mutationFn: ({ clinicId, doctorId }: { clinicId: string; doctorId: string }) =>
      clinicsApi.removeDoctor(clinicId, doctorId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['all-clinics'] }); setRemoveDoctorKey(null) },
  })

  function toggleDay(day: string, isEdit = false) {
    if (isEdit && editSchedule) {
      setEditSchedule(s => s ? {
        ...s,
        schedule: {
          ...s.schedule,
          days: s.schedule.days.includes(day)
            ? s.schedule.days.filter(d => d !== day)
            : [...s.schedule.days, day],
        },
      } : null)
    } else {
      setSchedule(s => ({
        ...s,
        days: s.days.includes(day) ? s.days.filter(d => d !== day) : [...s.days, day],
      }))
    }
  }

  return (
    <div className="p-6 max-w-6xl">
      <PageHeader
        title="🩺 إدارة العيادات"
        action={
          <div className="flex gap-2">
            <button onClick={() => setTab('list')}
              className={`px-4 py-2 rounded-xl text-sm font-cairo font-semibold transition-colors ${
                tab === 'list' ? 'bg-teal-500 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-teal-300'
              }`}>
              📋 القائمة
            </button>
            <button onClick={() => setTab('add')}
              className={`px-4 py-2 rounded-xl text-sm font-cairo font-semibold transition-colors ${
                tab === 'add' ? 'bg-teal-500 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-teal-300'
              }`}>
              + إضافة عيادة
            </button>
          </div>
        }
      />

      {/* ── تبويب القائمة ── */}
      {tab === 'list' && (
        <div>
          {/* فلتر التخصص */}
          <div className="mb-5">
            <select value={filterSpec} onChange={e => setFilterSpec(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm font-ibm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400">
              <option value="">كل التخصصات</option>
              {SPECIALTY_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
            </select>
          </div>

          {clinicsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 bg-gray-100 rounded-2xl animate-pulse" />)}
            </div>
          ) : !allClinics || allClinics.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
              <p className="text-4xl mb-2">🩺</p>
              <p className="text-gray-400 font-ibm text-sm">لا توجد عيادات مطابقة</p>
            </div>
          ) : (
            <div className="space-y-4">
              {allClinics.map((listing: any) =>
                listing.clinics?.map((clinic: any) => (
                  <div key={clinic.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">

                    {/* رأس العيادة */}
                    <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-100">
                      <div>
                        <h3 className="font-cairo font-bold text-gray-800 flex items-center gap-2">
                          {getSpecialtyIcon(clinic.specialty)} {clinic.name}
                          <span className="text-xs text-gray-500 font-ibm font-normal">
                            ({getSpecialtyLabel(clinic.specialty)})
                          </span>
                        </h3>
                        <p className="text-xs text-gray-400 font-ibm mt-0.5 flex items-center gap-1">
                          {getCategoryIcon(listing.category)} {listing.name}
                          {listing.state && ` — ${listing.state.nameAr}`}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {clinic.fbPostId ? (
                          <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg font-cairo">
                            ✓ منشور على فيسبوك
                          </span>
                        ) : (
                          <button onClick={() => setFbClinic({ id: clinic.id, name: clinic.name })}
                            className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg font-cairo transition-colors">
                            📘 إنشاء منشور
                          </button>
                        )}
                        <button onClick={() => setAddDoctorClinicId(clinic.id)}
                          className="text-xs bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 px-3 py-1.5 rounded-lg font-cairo transition-colors">
                          + طبيب
                        </button>
                        <button onClick={() => setDeleteClinicId(clinic.id)}
                          className="text-xs bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg font-cairo transition-colors">
                          حذف العيادة
                        </button>
                      </div>
                    </div>

                    {/* الأطباء */}
                    <div className="p-4">
                      {clinic.clinicDoctors.length === 0 ? (
                        <p className="text-xs text-gray-400 font-ibm">لم يُضف أطباء بعد</p>
                      ) : (
                        <div className="space-y-2">
                          {clinic.clinicDoctors.map((cd: any) => (
                            <div key={cd.id} className="flex items-start justify-between gap-3 bg-gray-50 rounded-xl px-4 py-3">
                              <div className="flex items-start gap-3">
                                <span className="text-xl">👨‍⚕️</span>
                                <div>
                                  <p className="text-sm font-cairo font-semibold text-gray-800">{cd.doctor.name}</p>
                                  {cd.schedule ? (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {cd.schedule.days?.map((d: string) => (
                                        <span key={d} className="text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded-full border border-green-100 font-ibm">{d}</span>
                                      ))}
                                      <span className="text-xs bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded-full border border-teal-100 font-ibm">
                                        {cd.schedule.timeFrom}—{cd.schedule.timeTo}
                                      </span>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-gray-400 font-ibm mt-1">لا توجد مواعيد</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex gap-2 shrink-0">
                                <button
                                  onClick={() => setEditSchedule({
                                    clinicId: clinic.id,
                                    doctorId: cd.doctor.id,
                                    schedule: cd.schedule ?? { days: [], timeFrom: '08:00', timeTo: '14:00' },
                                  })}
                                  className="text-xs text-blue-600 hover:text-blue-800 font-cairo px-2 py-1 hover:bg-blue-50 rounded-lg transition-colors">
                                  تعديل المواعيد
                                </button>
                                <button
                                  onClick={() => setRemoveDoctorKey({ clinicId: clinic.id, doctorId: cd.doctor.id })}
                                  className="text-xs text-red-500 hover:text-red-700 font-cairo px-2 py-1 hover:bg-red-50 rounded-lg transition-colors">
                                  إزالة
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ── تبويب إضافة عيادة ── */}
      {tab === 'add' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-xl">
          <div className="space-y-5">
            {/* اختيار المركز */}
            <div>
              <label className="block font-cairo font-semibold text-gray-700 text-sm mb-2">
                المركز أو المستشفى <span className="text-red-400">*</span>
              </label>
              {selectedListing ? (
                <div className="flex items-center justify-between bg-teal-50 rounded-xl px-4 py-2.5">
                  <span className="font-cairo font-semibold text-teal-700 text-sm">✓ {selectedListing.name}</span>
                  <button onClick={() => setSelectedListing(null)} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
                </div>
              ) : (
                <>
                  <input value={listingSearch} onChange={e => setListingSearch(e.target.value)}
                    placeholder="ابحث باسم المركز..."
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  {listings?.data && listingSearch.length > 1 && (
                    <div className="mt-1 border border-gray-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                      {listings.data.filter(l => l.category !== 'PHARMACY').map(l => (
                        <button key={l.id}
                          onClick={() => { setSelectedListing({ id: l.id, name: l.name }); setListingSearch('') }}
                          className="w-full text-right px-4 py-2.5 text-sm font-cairo hover:bg-teal-50 border-b border-gray-100 last:border-0 transition-colors">
                          {l.name}
                          <span className="text-xs text-gray-400 font-ibm me-2">{l.state?.nameAr}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <div>
              <label className="block font-cairo font-semibold text-gray-700 text-sm mb-2">
                اسم العيادة <span className="text-red-400">*</span>
              </label>
              <input value={clinicName} onChange={e => setClinicName(e.target.value)}
                placeholder="مثال: عيادة طب الأسنان"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" />
            </div>
            <div>
              <label className="block font-cairo font-semibold text-gray-700 text-sm mb-2">التخصص</label>
              <select value={clinicSpec} onChange={e => setClinicSpec(e.target.value as MedicalSpecialty)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400">
                {SPECIALTY_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => createClinicMut.mutate()}
                disabled={!selectedListing || !clinicName || createClinicMut.isPending}
                className="flex-1 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white font-cairo font-semibold py-2.5 rounded-xl transition-colors">
                {createClinicMut.isPending ? 'جاري...' : 'إضافة العيادة'}
              </button>
              <button onClick={() => setTab('list')}
                className="flex-1 border border-gray-200 text-gray-600 font-cairo py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── نافذة إضافة طبيب ── */}
      <FacebookPostModal
        clinicId={fbClinic?.id ?? null}
        clinicName={fbClinic?.name}
        onClose={() => setFbClinic(null)}
      />

      <Modal open={!!addDoctorClinicId} onClose={() => setAddDoctorClinicId(null)} title="إضافة طبيب للعيادة" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">الطبيب</label>
            <select value={selectedDoctorId} onChange={e => setSelectedDoctorId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400">
              <option value="">اختر الطبيب</option>
              {doctors?.map(d => (
                <option key={d.id} value={d.id}>{d.name} — {getSpecialtyLabel(d.specialty)}</option>
              ))}
            </select>
          </div>
          <ScheduleForm schedule={schedule} onToggleDay={(d) => toggleDay(d)}
            onTimeChange={(k, v) => setSchedule(s => ({ ...s, [k]: v }))} />
          <div className="flex gap-3 pt-2">
            <button onClick={() => addDoctorMut.mutate()}
              disabled={!selectedDoctorId || schedule.days.length === 0 || addDoctorMut.isPending}
              className="flex-1 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white font-cairo font-semibold py-2.5 rounded-xl transition-colors">
              {addDoctorMut.isPending ? 'جاري...' : 'إضافة الطبيب'}
            </button>
            <button onClick={() => setAddDoctorClinicId(null)}
              className="flex-1 border border-gray-200 text-gray-600 font-cairo py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
              إلغاء
            </button>
          </div>
        </div>
      </Modal>

      {/* ── نافذة تعديل المواعيد ── */}
      <Modal open={!!editSchedule} onClose={() => setEditSchedule(null)} title="تعديل مواعيد الطبيب" size="md">
        {editSchedule && (
          <div className="space-y-4">
            <ScheduleForm
              schedule={editSchedule.schedule}
              onToggleDay={(d) => toggleDay(d, true)}
              onTimeChange={(k, v) => setEditSchedule(s => s ? {
                ...s, schedule: { ...s.schedule, [k]: v }
              } : null)}
            />
            <div className="flex gap-3 pt-2">
              <button onClick={() => updateScheduleMut.mutate()}
                disabled={editSchedule.schedule.days.length === 0 || updateScheduleMut.isPending}
                className="flex-1 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white font-cairo font-semibold py-2.5 rounded-xl transition-colors">
                {updateScheduleMut.isPending ? 'جاري...' : 'حفظ المواعيد'}
              </button>
              <button onClick={() => setEditSchedule(null)}
                className="flex-1 border border-gray-200 text-gray-600 font-cairo py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirms */}
      <ConfirmDialog
        open={!!deleteClinicId}
        message="هل أنت متأكد من حذف هذه العيادة؟ سيُحذف جميع الأطباء المرتبطين بها."
        danger loading={deleteClinicMut.isPending}
        onOk={() => deleteClinicId && deleteClinicMut.mutate(deleteClinicId)}
        onCancel={() => setDeleteClinicId(null)}
      />
      <ConfirmDialog
        open={!!removeDoctorKey}
        message="هل أنت متأكد من إزالة هذا الطبيب من العيادة؟"
        danger loading={removeDoctorMut.isPending}
        onOk={() => removeDoctorKey && removeDoctorMut.mutate(removeDoctorKey)}
        onCancel={() => setRemoveDoctorKey(null)}
      />
    </div>
  )
}

// ── مكوّن مشترك لنموذج المواعيد ─────────────────────
function ScheduleForm({ schedule, onToggleDay, onTimeChange }: {
  schedule: Schedule
  onToggleDay: (day: string) => void
  onTimeChange: (key: 'timeFrom' | 'timeTo', val: string) => void
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-cairo font-semibold text-gray-700 mb-2">أيام العمل</label>
        <div className="flex flex-wrap gap-2">
          {WEEK_DAYS.map(day => (
            <button key={day} type="button" onClick={() => onToggleDay(day)}
              className={`px-3 py-1.5 rounded-xl text-sm font-cairo border transition-colors ${
                schedule.days.includes(day)
                  ? 'bg-teal-500 border-teal-500 text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-teal-300'
              }`}>
              {day}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">من</label>
          <input type="time" value={schedule.timeFrom}
            onChange={e => onTimeChange('timeFrom', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" dir="ltr" />
        </div>
        <div>
          <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">إلى</label>
          <input type="time" value={schedule.timeTo}
            onChange={e => onTimeChange('timeTo', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" dir="ltr" />
        </div>
      </div>
    </div>
  )
}
