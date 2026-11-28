// types/models.ts
// أنواع البيانات المشتركة — تعكس مخطط قاعدة البيانات

import {
  ListingCategory,
  ListingStatus,
  MedicalSpecialty,
  PromotionType,
  UserRole,
} from './enums'

// ── المستخدم ───────────────────────────────────────────
export interface User {
  id:        string
  name:      string
  email:     string
  phone:     string
  role:      UserRole
  createdAt: string
}

// نسخة مختصرة للعرض في الجداول
export interface UserSummary {
  id:    string
  name:  string
  email: string
  phone: string
  role:  UserRole
}

// ── الولاية ────────────────────────────────────────────
export interface State {
  id:     string
  nameAr: string
  nameEn: string
}

// ── المدينة ────────────────────────────────────────────
export interface City {
  id:      string
  nameAr:  string
  nameEn:  string
  stateId: string
  state?:  State
}

// ── جدول المواعيد ──────────────────────────────────────
export interface Schedule {
  days:     string[]  // ['السبت', 'الأحد', 'الاثنين']
  timeFrom: string    // '08:00'
  timeTo:   string    // '14:00'
}

// ── الطبيب ─────────────────────────────────────────────
export interface Doctor {
  id:        string
  name:      string
  phone?:    string
  specialty: MedicalSpecialty
  createdAt: string
}

// الطبيب مع عياداته
export interface DoctorWithClinics extends Doctor {
  clinicDoctors: ClinicDoctorWithClinic[]
}

// ── العيادة ────────────────────────────────────────────
export interface Clinic {
  id:        string
  listingId: string
  name:      string
  specialty: MedicalSpecialty
  createdAt: string
}

// العيادة مع أطبائها ومواعيدهم
export interface ClinicWithDoctors extends Clinic {
  clinicDoctors:  ClinicDoctorWithDoctor[]
  isAvailableNow: boolean
}

// ── ربط الطبيب بالعيادة ───────────────────────────────
export interface ClinicDoctor {
  id:        string
  clinicId:  string
  doctorId:  string
  schedule?: Schedule
  createdAt: string
}

export interface ClinicDoctorWithDoctor extends ClinicDoctor {
  doctor:         Doctor
  isAvailableNow: boolean
}

export interface ClinicDoctorWithClinic extends ClinicDoctor {
  clinic: ClinicWithListing
  isAvailableNow: boolean
}

export interface ClinicWithListing extends Clinic {
  listing: ListingSummary
}

// ── المركز / الصيدلية ──────────────────────────────────
export interface Listing {
  id:            string
  name:          string
  logoUrl?:      string
  phone?:        string
  category:      ListingCategory
  address?:      string
  schedule?:     Schedule        // مواعيد عمل المكان
  lat?:          number
  lng?:          number
  stateId?:      string
  cityId?:       string
  status:        ListingStatus
  submittedById?: string
  reviewedById?:  string
  reviewNote?:    string
  reviewedAt?:    string
  createdAt:      string
  updatedAt:      string
}

// نسخة مختصرة للبطاقات والقوائم
export interface ListingSummary {
  id:       string
  name:     string
  logoUrl?: string
  category: ListingCategory
  state?:   { nameAr: string }
  city?:    { nameAr: string }
}

// المركز مع تفاصيله الكاملة
export interface ListingDetail extends Listing {
  state?:        { nameAr: string; nameEn: string }
  city?:         { nameAr: string; nameEn: string }
  clinics:       ClinicWithDoctors[]
  promotions:    Promotion[]
  isAvailableNow: boolean
  clinicsCount:   number
  doctorsCount:   number
}

// المركز في قائمة النتائج
export interface ListingInList extends Listing {
  state?:         { nameAr: string }
  city?:          { nameAr: string }
  clinics:        ClinicWithDoctors[]
  promotions:     { id: string; title: string; type: PromotionType }[]
  isAvailableNow: boolean
  clinicsCount:   number
  doctorsCount:   number
}

// ── العروض والإعلانات ──────────────────────────────────
export interface Promotion {
  id:          string
  listingId:   string
  title:       string
  description?: string
  imageUrl?:   string
  type:        PromotionType
  isActive:    boolean
  startDate?:  string
  endDate?:    string
  createdAt:   string
  listing?:    ListingSummary
}

// ── نتائج البحث ────────────────────────────────────────
export interface SearchResults {
  query: URLSearchParams
  results: {
    doctors:  DoctorSearchResult[]
    listings: ListingInList[]
    total:    number
  }
}

export interface DoctorSearchResult extends DoctorWithClinics {
  _resultType: 'doctor'
}

// ── الإحصائيات (لوحة الأدمن) ──────────────────────────
export interface DashboardStats {
  totalListings:    number
  pendingListings:  number
  approvedListings: number
  totalPharmacies:  number
  activePromotions: number
  totalUsers:       number
}

// ── إحصائيات التخصصات ─────────────────────────────────
export interface SpecialtyCount {
  specialty: MedicalSpecialty
  count:     number
}
