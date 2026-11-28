// packages/shared/src/utils/schedule.ts
// دوال حساب المواعيد — تُستخدم في الويب والتطبيق والأدمن
import { Schedule } from '../types/models'
import { WEEK_DAYS, WeekDayAr } from '../constants/categories'

// تحويل "08:00" إلى دقائق
function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// اليوم الحالي بالعربية
export function getTodayAr(): WeekDayAr {
  const dayIndex = new Date().getDay() // 0=الأحد
  const map: Record<number, WeekDayAr> = {
    6: 'السبت', 0: 'الأحد', 1: 'الاثنين',
    2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة',
  }
  return map[dayIndex]
}

// هل متاح الآن؟
export function isAvailableNow(schedule: Schedule | null | undefined): boolean {
  if (!schedule?.days?.length) return false
  const today = getTodayAr()
  if (!schedule.days.includes(today)) return false
  const now = new Date()
  const current = now.getHours() * 60 + now.getMinutes()
  const from = timeToMinutes(schedule.timeFrom)
  const to   = timeToMinutes(schedule.timeTo)
  if (to < from) return current >= from || current <= to
  return current >= from && current <= to
}

// هل متاح في يوم معين؟
export function isAvailableOnDay(schedule: Schedule | null | undefined, day: string): boolean {
  return schedule?.days?.includes(day) ?? false
}

// هل صباحي أم مسائي؟
export function getPeriod(schedule: Schedule): 'morning' | 'evening' {
  const [h] = schedule.timeFrom.split(':').map(Number)
  return h < 12 ? 'morning' : 'evening'
}

// تنسيق الوقت للعرض: "08:00" ← "٨:٠٠ ص"
export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const period = h < 12 ? 'ص' : 'م'
  const hour   = h > 12 ? h - 12 : h === 0 ? 12 : h
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`
}

// تنسيق المواعيد للعرض: "السبت — الاثنين | ٨ص — ٢م"
export function formatSchedule(schedule: Schedule): string {
  const days = schedule.days.join('، ')
  return `${days}  |  ${formatTime(schedule.timeFrom)} — ${formatTime(schedule.timeTo)}`
}

// أقصر نص للمواعيد: "السبت، الأحد | ٨ص"
export function formatScheduleShort(schedule: Schedule): string {
  const days = schedule.days.slice(0, 2).join('، ')
  const more = schedule.days.length > 2 ? ` +${schedule.days.length - 2}` : ''
  return `${days}${more}  |  ${formatTime(schedule.timeFrom)}`
}
