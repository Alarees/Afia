// packages/shared/src/utils/validators.ts

// التحقق من رقم الهاتف السوداني (09xxxxxxxx أو 01xxxxxxxx)
export function isValidSudanesePhone(phone: string): boolean {
  return /^(09|01)\d{8}$/.test(phone)
}

// التحقق من البريد الإلكتروني
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// التحقق من كلمة المرور (8 أحرف على الأقل)
export function isValidPassword(password: string): boolean {
  return password.length >= 8
}

// التحقق من الإحداثيات (السودان تقريباً)
export function isValidCoords(lat: number, lng: number): boolean {
  return lat >= 3 && lat <= 23 && lng >= 22 && lng <= 38
}

// التحقق من حجم الملف (بالـ MB)
export function isValidFileSize(file: File, maxMB = 2): boolean {
  return file.size <= maxMB * 1024 * 1024
}

// التحقق من نوع الصورة
export function isValidImageType(file: File): boolean {
  return ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'].includes(file.type)
}

// رسائل الأخطاء
export const VALIDATION_MESSAGES = {
  required: 'هذا الحقل مطلوب',
  email:    'البريد الإلكتروني غير صالح',
  phone:    'رقم الهاتف يجب أن يبدأ بـ 09 أو 01 ويتكون من 10 أرقام',
  password: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
  coords:   'الموقع خارج نطاق السودان',
  fileSize: 'حجم الملف يتجاوز 2MB',
  fileType: 'نوع الملف غير مدعوم (JPG, PNG, SVG, WebP فقط)',
} as const
