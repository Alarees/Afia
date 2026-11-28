// src/utils/schedule.ts
// حساب حالة "متاح الآن" من بيانات جدول المواعيد

export interface Schedule {
  days: string[]   // ['السبت', 'الأحد', 'الاثنين']
  timeFrom: string // '08:00'
  timeTo: string   // '14:00'
}

const DAY_NAMES_AR: Record<number, string> = {
  0: 'الأحد',
  1: 'الاثنين',
  2: 'الثلاثاء',
  3: 'الأربعاء',
  4: 'الخميس',
  5: 'الجمعة',
  6: 'السبت',
}

// الوقت الحالي بتوقيت السودان (UTC+2) بغض النظر عن توقيت السيرفر
const TZ = 'Africa/Khartoum'
export function nowInSudan(date: Date = new Date()): { dayIndex: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? ''
  const dayIndex = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { dayIndex, minutes: parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10) }
}

// تحويل "08:00" إلى دقائق من بداية اليوم
function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// هل العيادة/الطبيب متاح الآن؟
export function isAvailableNow(schedule: Schedule | null | undefined): boolean {
  if (!schedule?.days?.length) return false

  const { dayIndex, minutes: currentMinutes } = nowInSudan()
  const todayAr = DAY_NAMES_AR[dayIndex]

  if (!schedule.days.includes(todayAr)) return false

  const fromMinutes = timeToMinutes(schedule.timeFrom)
  const toMinutes = timeToMinutes(schedule.timeTo)

  // دعم المواعيد التي تتجاوز منتصف الليل
  if (toMinutes < fromMinutes) {
    return currentMinutes >= fromMinutes || currentMinutes <= toMinutes
  }

  return currentMinutes >= fromMinutes && currentMinutes <= toMinutes
}

// هل العيادة متاحة في يوم معين؟
export function isAvailableOnDay(schedule: Schedule | null | undefined, day: string): boolean {
  if (!schedule?.days?.length) return false
  return schedule.days.includes(day)
}

// هل العيادة متاحة في وقت معين (صباحي/مسائي)؟
export function isAvailableAtPeriod(
  schedule: Schedule | null | undefined,
  period: 'morning' | 'evening'
): boolean {
  if (!schedule) return false
  const fromMinutes = timeToMinutes(schedule.timeFrom)
  // صباحي = يبدأ قبل 12 ظهراً، مسائي = يبدأ بعد 12 ظهراً
  return period === 'morning' ? fromMinutes < 720 : fromMinutes >= 720
}

// حساب متاح الآن لمجموعة من المواعيد (أطباء عيادة واحدة)
export function isClinicAvailableNow(schedules: (Schedule | null | undefined)[]): boolean {
  return schedules.some(s => isAvailableNow(s))
}

// حساب متاح الآن لمجموعة عيادات مركز
export function isListingAvailableNow(
  clinicSchedules: (Schedule | null | undefined)[][]
): boolean {
  return clinicSchedules.some(schedules => isClinicAvailableNow(schedules))
}

// تنسيق المواعيد للعرض
export function formatSchedule(schedule: Schedule): string {
  const days = schedule.days.join(' — ')
  return `${days} | ${schedule.timeFrom} — ${schedule.timeTo}`
}
