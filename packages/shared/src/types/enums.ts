// types/enums.ts
// جميع الـ Enums المشتركة بين الويب، التطبيق، ولوحة الإدارة

// ── فئات المراكز ──────────────────────────────────────
export enum ListingCategory {
  HEALTH_CENTER = 'HEALTH_CENTER', // مركز صحي
  HOSPITAL      = 'HOSPITAL',      // مستشفى
  PHARMACY      = 'PHARMACY',      // صيدلية
}

// ── حالة الطلب ────────────────────────────────────────
export enum ListingStatus {
  PENDING  = 'PENDING',  // معلّق
  APPROVED = 'APPROVED', // مقبول
  REJECTED = 'REJECTED', // مرفوض
}

// ── التخصصات الطبية ───────────────────────────────────
export enum MedicalSpecialty {
  GENERAL       = 'GENERAL',       // طب عمومي
  INTERNAL      = 'INTERNAL',      // الباطنية
  SURGERY       = 'SURGERY',       // الجراحة العامة
  OBSTETRICS    = 'OBSTETRICS',    // النساء والتوليد
  DENTISTRY     = 'DENTISTRY',     // طب الأسنان
  PEDIATRICS    = 'PEDIATRICS',    // طب الأطفال
  ORTHOPEDICS   = 'ORTHOPEDICS',   // العظام والمفاصل
  CARDIOLOGY    = 'CARDIOLOGY',    // القلب والأوعية
  DERMATOLOGY   = 'DERMATOLOGY',   // الجلدية
  OPHTHALMOLOGY = 'OPHTHALMOLOGY', // طب العيون
  ENT           = 'ENT',           // الأنف والأذن والحنجرة
  NEUROLOGY     = 'NEUROLOGY',     // الأعصاب
  PSYCHIATRY    = 'PSYCHIATRY',    // الطب النفسي
  UROLOGY       = 'UROLOGY',       // المسالك البولية
  RADIOLOGY     = 'RADIOLOGY',     // الأشعة
  LABORATORY    = 'LABORATORY',    // المختبر والتحاليل
  EMERGENCY     = 'EMERGENCY',     // الطوارئ
}

// ── نوع العرض ─────────────────────────────────────────
export enum PromotionType {
  FREE = 'FREE', // مجاني
  PAID = 'PAID', // مدفوع — يظهر في موضع مميز
}

// ── دور المستخدم ──────────────────────────────────────
export enum UserRole {
  ADMIN  = 'ADMIN',
  PUBLIC = 'PUBLIC',
}

// ── أيام الأسبوع (بالعربية — تُستخدم في الـ schedule) ──
export enum WeekDay {
  SATURDAY  = 'السبت',
  SUNDAY    = 'الأحد',
  MONDAY    = 'الاثنين',
  TUESDAY   = 'الثلاثاء',
  WEDNESDAY = 'الأربعاء',
  THURSDAY  = 'الخميس',
  FRIDAY    = 'الجمعة',
}
