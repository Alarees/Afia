// packages/shared/src/constants/categories.ts
import { ListingCategory, ListingStatus, PromotionType, UserRole } from '../types/enums'

// ── فئات المراكز ──────────────────────────────────────
export const CATEGORY_META: Record<ListingCategory, { label: string; icon: string }> = {
  [ListingCategory.HEALTH_CENTER]: { label: 'مركز صحي', icon: '🏥' },
  [ListingCategory.HOSPITAL]:      { label: 'مستشفى',   icon: '🏨' },
  [ListingCategory.PHARMACY]:      { label: 'صيدلية',   icon: '💊' },
}

export const CATEGORY_OPTIONS = Object.entries(CATEGORY_META).map(([value, meta]) => ({
  value: value as ListingCategory,
  label: meta.label,
  icon:  meta.icon,
}))

// ── حالات الطلب ───────────────────────────────────────
export const STATUS_META: Record<ListingStatus, { label: string; color: string }> = {
  [ListingStatus.PENDING]:  { label: 'معلّق',  color: 'orange' },
  [ListingStatus.APPROVED]: { label: 'مقبول',  color: 'green'  },
  [ListingStatus.REJECTED]: { label: 'مرفوض', color: 'red'    },
}

// ── نوع العروض ────────────────────────────────────────
export const PROMOTION_TYPE_META: Record<PromotionType, { label: string }> = {
  [PromotionType.FREE]: { label: 'مجاني'  },
  [PromotionType.PAID]: { label: 'مدفوع' },
}

// ── أدوار المستخدمين ──────────────────────────────────
export const USER_ROLE_META: Record<UserRole, { label: string }> = {
  [UserRole.ADMIN]:  { label: 'مدير النظام' },
  [UserRole.PUBLIC]: { label: 'مستخدم عام'  },
}

// ── أيام الأسبوع ──────────────────────────────────────
export const WEEK_DAYS = [
  'السبت',
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
] as const

export type WeekDayAr = typeof WEEK_DAYS[number]

// ── فترات اليوم ───────────────────────────────────────
export const TIME_PERIODS = [
  { value: 'morning', label: 'صباحي (قبل 12 ظهراً)' },
  { value: 'evening', label: 'مسائي (بعد 12 ظهراً)' },
] as const

export type TimePeriod = 'morning' | 'evening'
