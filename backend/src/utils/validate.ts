// src/utils/validate.ts
// مساعدات صغيرة للتحقق من مدخلات الـ query/body

export interface Pagination {
  page: number
  limit: number
  skip: number
}

/** ترقيم صفحات آمن: يمنع القيم السالبة/غير الرقمية ويضع سقفاً لـ limit */
export function parsePagination(
  query: Record<string, unknown>,
  defaultLimit = 20,
  maxLimit = 100
): Pagination {
  const toInt = (v: unknown, fallback: number) => {
    const n = parseInt(String(v ?? ''), 10)
    return Number.isFinite(n) && n > 0 ? n : fallback
  }
  const page  = toInt(query.page, 1)
  const limit = Math.min(toInt(query.limit, defaultLimit), maxLimit)
  return { page, limit, skip: (page - 1) * limit }
}

/** يرجع القيمة إن كانت ضمن قيم الـ enum، وإلا undefined */
export function parseEnum<T extends Record<string, string>>(
  enumObj: T,
  value: unknown
): T[keyof T] | undefined {
  return typeof value === 'string' && (Object.values(enumObj) as string[]).includes(value)
    ? (value as T[keyof T])
    : undefined
}

/** JSON.parse آمن (يرجع undefined بدل رمي خطأ) */
export function safeJsonParse<T = unknown>(value: unknown): T | undefined {
  if (typeof value !== 'string') return undefined
  try { return JSON.parse(value) as T } catch { return undefined }
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const VALID_DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']

/** يتحقق من شكل جدول المواعيد {days, timeFrom, timeTo} */
export function isValidSchedule(s: unknown): s is { days: string[]; timeFrom: string; timeTo: string } {
  if (!s || typeof s !== 'object') return false
  const o = s as Record<string, unknown>
  return (
    Array.isArray(o.days) && o.days.length > 0 &&
    o.days.every((d) => typeof d === 'string' && VALID_DAYS.includes(d)) &&
    typeof o.timeFrom === 'string' && TIME_RE.test(o.timeFrom) &&
    typeof o.timeTo   === 'string' && TIME_RE.test(o.timeTo)
  )
}
