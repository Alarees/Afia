// packages/shared/src/types/api.ts
// أشكال طلبات واستجابات الـ API

import {
  User, Listing, ListingInList, ListingDetail,
  Doctor, DoctorWithClinics,
  Clinic, ClinicWithDoctors,
  Promotion, Schedule,
  DashboardStats, SpecialtyCount, SearchResults,
} from './models'

import {
  ListingCategory, ListingStatus,
  MedicalSpecialty, PromotionType,
} from './enums'

// ── استجابة عامة ──────────────────────────────────────
export interface ApiResponse<T> {
  data?:    T
  message?: string
  errors?:  { msg: string; path: string }[]
}

// ── Pagination ────────────────────────────────────────
export interface Paginated<T> {
  data:       T[]
  pagination: {
    total: number
    page:  number
    limit: number
    pages: number
  }
}

// ══════════════════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════════════════
export interface RegisterRequest {
  name:     string
  email:    string
  phone:    string
  password: string
}

export interface LoginRequest {
  email:    string
  password: string
}

export interface AuthResponse {
  user:         User
  accessToken:  string
  refreshToken: string
}

export interface RefreshRequest {
  refreshToken: string
}

// ══════════════════════════════════════════════════════
// LISTINGS — المراكز والصيدليات
// ══════════════════════════════════════════════════════
export interface ListingsQuery {
  search?:      string
  category?:    ListingCategory | 'HEALTH' | string  // HEALTH = مركز + مستشفى، وقائمة بفواصل مدعومة
  stateId?:     string
  cityId?:      string
  specialty?:   string
  day?:         string
  availableNow?: boolean
  page?:        number
  limit?:       number
}

export interface CreateListingRequest {
  name:      string
  phone?:    string
  category:  ListingCategory
  address?:  string
  lat:       number
  lng:       number
  stateId:   string
  cityId?:   string
  logo?:     File   // رفع الشعار
}

export interface ListingsResponse      extends Paginated<ListingInList> {}
export interface ListingDetailResponse extends ListingDetail {}

// ══════════════════════════════════════════════════════
// CLINICS — العيادات
// ══════════════════════════════════════════════════════
export interface ClinicsQuery {
  specialty?:    MedicalSpecialty
  stateId?:      string
  day?:          string
  period?:       'morning' | 'evening'
  availableNow?: boolean
}

export interface CreateClinicRequest {
  listingId: string
  name:      string
  specialty: MedicalSpecialty
}

export interface AddDoctorToClinicRequest {
  doctorId: string
  schedule?: Schedule
}

export interface UpdateDoctorScheduleRequest {
  schedule: Schedule
}

// ══════════════════════════════════════════════════════
// DOCTORS — الأطباء
// ══════════════════════════════════════════════════════
export interface DoctorsQuery {
  search?:       string
  specialty?:    MedicalSpecialty
  stateId?:      string
  day?:          string
  period?:       'morning' | 'evening'
  availableNow?: boolean
}

export interface CreateDoctorRequest {
  name:      string
  specialty: MedicalSpecialty
  phone?:    string
}

export interface DoctorResponse         extends DoctorWithClinics {}
export interface DoctorListResponse     extends Doctor {}

// ══════════════════════════════════════════════════════
// PROMOTIONS — العروض والإعلانات
// ══════════════════════════════════════════════════════
export interface CreatePromotionRequest {
  listingId:    string
  title:        string
  description?: string
  imageUrl?:    string
  type:         PromotionType
  startDate?:   string
  endDate?:     string
}

export interface UpdatePromotionRequest extends Partial<CreatePromotionRequest> {
  isActive?: boolean
}

// ══════════════════════════════════════════════════════
// SEARCH — البحث المتقدم
// ══════════════════════════════════════════════════════
export interface SearchQuery {
  q?:            string   // نص حر (مكان أو طبيب)
  category?:     ListingCategory | 'HEALTH' | string
  specialty?:    MedicalSpecialty
  stateId?:      string
  cityId?:       string
  day?:          string
  period?:       'morning' | 'evening'
  availableNow?: boolean
  page?:         number
  limit?:        number
}

export interface SearchResponse extends SearchResults {
  pagination: { total: number; page: number; limit: number; pages: number }
}

// ══════════════════════════════════════════════════════
// ADMIN — لوحة الإدارة
// ══════════════════════════════════════════════════════
export interface DashboardResponse {
  stats:         DashboardStats
  recentPending: ListingInList[]
}

export interface ReviewListingRequest {
  note?: string
}

export interface SpecialtiesResponse {
  specialty: MedicalSpecialty
  count:     number
}

// ══════════════════════════════════════════════════════
// GEO — الولايات والمدن
// ══════════════════════════════════════════════════════
export interface StateWithCount {
  id:     string
  nameAr: string
  nameEn: string
  _count: { listings: number }
}

export interface CityOption {
  id:     string
  nameAr: string
  nameEn: string
}
