// packages/shared/src/utils/format.ts
// دوال تنسيق مشتركة

import { ListingCategory, MedicalSpecialty } from '../types/enums'
import { CATEGORY_META } from '../constants/categories'
import { SPECIALTY_META } from '../constants/specialties'

// تنسيق رقم الهاتف: "0912345678" ← "0912 345 678"
export function formatPhone(phone: string): string {
  return phone.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3')
}

// اسم الفئة بالعربية
export function getCategoryLabel(category: ListingCategory): string {
  return CATEGORY_META[category]?.label ?? category
}

// أيقونة الفئة
export function getCategoryIcon(category: ListingCategory): string {
  return CATEGORY_META[category]?.icon ?? '🏥'
}

// اسم التخصص بالعربية
export function getSpecialtyLabel(specialty: MedicalSpecialty): string {
  return SPECIALTY_META[specialty]?.label ?? specialty
}

// أيقونة التخصص
export function getSpecialtyIcon(specialty: MedicalSpecialty): string {
  return SPECIALTY_META[specialty]?.icon ?? '🩺'
}

// تنسيق التاريخ: "2025-01-15T..." ← "١٥ يناير ٢٠٢٥"
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('ar-SD', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}

// تنسيق التاريخ المختصر: "١٥/٠١/٢٠٢٥"
export function formatDateShort(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('ar-SD')
}

// "منذ ٣ أيام"
export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins  < 1)  return 'الآن'
  if (mins  < 60) return `منذ ${mins} دقيقة`
  if (hours < 24) return `منذ ${hours} ساعة`
  if (days  < 30) return `منذ ${days} يوم`
  return formatDateShort(dateStr)
}

// بناء رابط Google Maps من الإحداثيات
export function buildMapsUrl(lat: number, lng: number, label?: string): string {
  const query = label ? encodeURIComponent(label) : `${lat},${lng}`
  return `https://www.google.com/maps/search/?api=1&query=${query}&query_place_id=${lat},${lng}`
}

// بناء رابط الاتصال
export function buildTelUrl(phone: string): string {
  return `tel:${phone.replace(/\s/g, '')}`
}
