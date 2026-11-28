// src/pages/DoctorsAdminPage.tsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { doctorsApi } from '@/lib/api'
import { MedicalSpecialty, SPECIALTY_OPTIONS, getSpecialtyLabel, getSpecialtyIcon } from '@/shared/index'
import { PageHeader, ConfirmDialog } from '@/components/common/StatusBadge'
import Table from '@/components/common/Table'
import Modal from '@/components/common/Modal'

export default function DoctorsAdminPage() {
  const qc = useQueryClient()
  const [search,   setSearch]   = useState('')
  const [spec,     setSpec]     = useState('')
  const [modal,    setModal]    = useState(false)
  const [editDoc,  setEditDoc]  = useState<{ id: string; name: string; specialty: MedicalSpecialty; phone: string } | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [form, setForm] = useState({ name: '', specialty: MedicalSpecialty.GENERAL as MedicalSpecialty, phone: '' })

  const { data: doctors, isLoading } = useQuery({
    queryKey: ['doctors', search, spec],
    queryFn:  () => doctorsApi.getAll({ search, specialty: spec }),
  })

  const createMut = useMutation({
    mutationFn: () => doctorsApi.create({ name: form.name, specialty: form.specialty, phone: form.phone || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['doctors'] }); closeModal() },
  })

  const updateMut = useMutation({
    mutationFn: () => doctorsApi.update(editDoc!.id, { name: form.name, specialty: form.specialty, phone: form.phone || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['doctors'] }); closeModal() },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => doctorsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['doctors'] }); setDeleteId(null) },
  })

  function openCreate() {
    setEditDoc(null)
    setForm({ name: '', specialty: MedicalSpecialty.GENERAL, phone: '' })
    setModal(true)
  }

  function openEdit(doc: typeof editDoc) {
    setEditDoc(doc)
    setForm({ name: doc!.name, specialty: doc!.specialty, phone: doc!.phone ?? '' })
    setModal(true)
  }

  function closeModal() { setModal(false); setEditDoc(null) }

  function handleSave() {
    if (!form.name.trim()) return
    if (editDoc) updateMut.mutate(); else createMut.mutate()
  }

  const isBusy = createMut.isPending || updateMut.isPending

  return (
    <div className="p-6 max-w-5xl">
      <PageHeader
        title="👨‍⚕️ الأطباء"
        subtitle={`${doctors?.length ?? 0} طبيب`}
        action={
          <button onClick={openCreate} className="bg-teal-500 hover:bg-teal-600 text-white text-sm font-cairo font-semibold px-4 py-2.5 rounded-xl transition-colors">
            + إضافة طبيب
          </button>
        }
      />

      {/* الفلاتر */}
      <div className="flex flex-wrap gap-3 mb-5">
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="ابحث باسم الطبيب..."
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm font-ibm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400 w-56"
        />
        <select value={spec} onChange={e => setSpec(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm font-ibm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400">
          <option value="">كل التخصصات</option>
          {SPECIALTY_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
        </select>
      </div>

      <Table
        keyField="id"
        loading={isLoading}
        data={doctors ?? []}
        emptyText="لا يوجد أطباء مطابقون"
        columns={[
          {
            key: 'name', header: 'الطبيب',
            render: row => (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-base">👨‍⚕️</div>
                <div>
                  <p className="font-cairo font-semibold text-gray-800 text-sm">{row.name}</p>
                  <p className="text-xs text-gray-400 font-ibm">{row.phone ?? '—'}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'specialty', header: 'التخصص', width: '160px',
            render: row => (
              <span className="text-xs font-cairo flex items-center gap-1">
                {getSpecialtyIcon(row.specialty)} {getSpecialtyLabel(row.specialty)}
              </span>
            ),
          },
          {
            key: 'actions', header: 'إجراءات', width: '120px',
            render: row => (
              <div className="flex gap-2">
                <button onClick={() => openEdit({ id: row.id, name: row.name, specialty: row.specialty, phone: row.phone ?? '' })}
                  className="text-xs text-teal-600 hover:text-teal-700 font-cairo px-2 py-1 hover:bg-teal-50 rounded-lg transition-colors">
                  تعديل
                </button>
                <button onClick={() => setDeleteId(row.id)}
                  className="text-xs text-red-500 hover:text-red-700 font-cairo px-2 py-1 hover:bg-red-50 rounded-lg transition-colors">
                  حذف
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* نافذة إضافة/تعديل */}
      <Modal open={modal} onClose={closeModal} title={editDoc ? 'تعديل بيانات الطبيب' : 'إضافة طبيب جديد'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
              اسم الطبيب <span className="text-red-400">*</span>
            </label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="مثال: د. أحمد محمد"
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" />
          </div>
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">التخصص</label>
            <select value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value as MedicalSpecialty }))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400">
              {SPECIALTY_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-cairo font-semibold text-gray-700 mb-1.5">
              رقم الهاتف <span className="text-gray-400 font-normal text-xs">(اختياري)</span>
            </label>
            <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="09xxxxxxxx"
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-ibm focus:outline-none focus:ring-2 focus:ring-teal-400" dir="ltr" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} disabled={!form.name.trim() || isBusy}
              className="flex-1 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white font-cairo font-semibold py-2.5 rounded-xl transition-colors">
              {isBusy ? 'جاري...' : editDoc ? 'حفظ التعديلات' : 'إضافة'}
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
        message="هل أنت متأكد من حذف هذا الطبيب؟ سيُزال من جميع العيادات المرتبطة به."
        danger
        loading={deleteMut.isPending}
        onOk={() => deleteId && deleteMut.mutate(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
