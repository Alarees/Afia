// packages/shared/src/constants/specialties.ts
import { MedicalSpecialty } from '../types/enums'

export interface SpecialtyMeta {
  label: string  // الاسم العربي
  icon:  string  // إيموجي
}

export const SPECIALTY_META: Record<MedicalSpecialty, SpecialtyMeta> = {
  [MedicalSpecialty.GENERAL]:       { label: 'طب عمومي',            icon: '🩺' },
  [MedicalSpecialty.INTERNAL]:      { label: 'الباطنية',             icon: '🧬' },
  [MedicalSpecialty.SURGERY]:       { label: 'الجراحة العامة',       icon: '🔪' },
  [MedicalSpecialty.OBSTETRICS]:    { label: 'النساء والتوليد',      icon: '🤰' },
  [MedicalSpecialty.DENTISTRY]:     { label: 'طب الأسنان',           icon: '🦷' },
  [MedicalSpecialty.PEDIATRICS]:    { label: 'طب الأطفال',           icon: '👶' },
  [MedicalSpecialty.ORTHOPEDICS]:   { label: 'العظام والمفاصل',      icon: '🦴' },
  [MedicalSpecialty.CARDIOLOGY]:    { label: 'القلب والأوعية',       icon: '❤️' },
  [MedicalSpecialty.DERMATOLOGY]:   { label: 'الجلدية',              icon: '🧴' },
  [MedicalSpecialty.OPHTHALMOLOGY]: { label: 'طب العيون',            icon: '👁️' },
  [MedicalSpecialty.ENT]:           { label: 'الأنف والأذن والحنجرة', icon: '👂' },
  [MedicalSpecialty.NEUROLOGY]:     { label: 'الأعصاب',              icon: '🧠' },
  [MedicalSpecialty.PSYCHIATRY]:    { label: 'الطب النفسي',          icon: '🧘' },
  [MedicalSpecialty.UROLOGY]:       { label: 'المسالك البولية',      icon: '💧' },
  [MedicalSpecialty.RADIOLOGY]:     { label: 'الأشعة',               icon: '☢️' },
  [MedicalSpecialty.LABORATORY]:    { label: 'المختبر والتحاليل',    icon: '🧪' },
  [MedicalSpecialty.EMERGENCY]:     { label: 'الطوارئ',              icon: '🚨' },
}

// قائمة مرتبة للعرض في الفلاتر والقوائم المنسدلة
export const SPECIALTY_OPTIONS = Object.entries(SPECIALTY_META).map(
  ([value, meta]) => ({
    value: value as MedicalSpecialty,
    label: meta.label,
    icon:  meta.icon,
  })
)
