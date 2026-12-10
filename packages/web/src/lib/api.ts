// src/lib/api.ts
import {
  ListingsQuery, ListingsResponse, ListingDetail,
  ClinicsQuery, CreateClinicRequest,
  DoctorsQuery, CreateDoctorRequest,
  SearchQuery, SearchResponse,
  AuthResponse, LoginRequest, RegisterRequest,
  DashboardResponse,
  StateWithCount, CityOption,
  Promotion,
} from '@/shared/index'

// في التطوير: '' ويُوجَّه /api عبر proxy في Vite.
// في الإنتاج: يُضبط VITE_API_URL على رابط الـ API (مثال: https://api.afyh.io)
const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const BASE = `${API_ORIGIN}/api/v1`

function getToken() {
  return localStorage.getItem('accessToken')
}

async function req<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw { status: res.status, message: data?.message ?? 'حدث خطأ', errors: data?.errors }
  return data
}

async function upload<T>(path: string, form: FormData): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw {
    status: res.status,
    message: data?.message ?? data?.errors?.[0]?.msg ?? 'حدث خطأ، يرجى المحاولة مجدداً',
    errors: data?.errors,
  }
  return data
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

// ── Auth ──────────────────────────────────────────────
export const authApi = {
  register: (body: RegisterRequest) =>
    req<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: LoginRequest) =>
    req<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => req<AuthResponse['user']>('/auth/me'),

  refresh: (refreshToken: string) =>
    req<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
}

// ── Listings ──────────────────────────────────────────
export const listingsApi = {
  getAll: (params: ListingsQuery = {}) =>
    req<ListingsResponse>(`/listings${buildQuery(params as Record<string, string>)}`),

  getById: (id: string) =>
    req<ListingDetail>(`/listings/${id}`),

  getFeatured: () =>
    req<Promotion[]>('/listings/featured'),

  getMySubmissions: () =>
    req<ListingDetail[]>('/listings/my/submissions'),

  create: (form: FormData) =>
    upload<{ listing: ListingDetail; message: string }>('/listings', form),
}

// ── Clinics ───────────────────────────────────────────
export const clinicsApi = {
  getAll: (params: ClinicsQuery = {}) =>
    req<ListingDetail[]>(`/clinics${buildQuery(params as Record<string, string>)}`),

  getSpecialties: () =>
    req<{ specialty: string; count: number }[]>('/clinics/specialties'),

  getById: (id: string) =>
    req<{ id: string; name: string; specialty: string; isAvailableNow: boolean }>(`/clinics/${id}`),

  create: (body: CreateClinicRequest) =>
    req('/clinics', { method: 'POST', body: JSON.stringify(body) }),

  addDoctor: (clinicId: string, body: { doctorId: string; schedule?: object }) =>
    req(`/clinics/${clinicId}/doctors`, { method: 'POST', body: JSON.stringify(body) }),
}

// ── Doctors ───────────────────────────────────────────
export const doctorsApi = {
  getAll: (params: DoctorsQuery = {}) =>
    req<{ id: string; name: string; specialty: string; clinicDoctors: unknown[] }[]>(
      `/doctors${buildQuery(params as Record<string, string>)}`
    ),

  getById: (id: string) =>
    req(`/doctors/${id}`),

  create: (body: CreateDoctorRequest) =>
    req('/doctors', { method: 'POST', body: JSON.stringify(body) }),
}

// ── Promotions ────────────────────────────────────────
export const promotionsApi = {
  getFeatured: () =>
    req<Promotion[]>('/promotions/featured'),

  getAll: (params?: { type?: string; listingId?: string }) =>
    req<Promotion[]>(`/promotions${buildQuery((params ?? {}) as Record<string, string>)}`),
}

// ── Search ────────────────────────────────────────────
export const searchApi = {
  search: (params: SearchQuery) =>
    req<SearchResponse>(`/search${buildQuery(params as Record<string, string>)}`),

  getStates: () =>
    req<StateWithCount[]>('/search/states'),

  getCities: (stateId: string) =>
    req<CityOption[]>(`/search/cities/${stateId}`),
}

// ── Admin ─────────────────────────────────────────────
export const adminApi = {
  getDashboard: () =>
    req<DashboardResponse>('/admin/dashboard'),

  getPending: () =>
    req<ListingDetail[]>('/admin/pending'),

  approve: (id: string, note?: string) =>
    req(`/admin/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ note }) }),

  reject: (id: string, note?: string) =>
    req(`/admin/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ note }) }),

  getUsers: () =>
    req('/admin/users'),
}

// ── Extensions ────────────────────────────────────────
// تعديل وحذف من قِبل المستخدم
export const myListingsApi = {
  update: (id: string, form: FormData) =>
    fetch(`/api/v1/listings/my/${id}`, {
      method:  'PUT',
      headers: { Authorization: `Bearer ${localStorage.getItem('accessToken') ?? ''}` },
      body:    form,
    }).then(r => r.json()),

  delete: (id: string) =>
    req<{ message: string }>(`/listings/my/${id}`, { method: 'DELETE' }),
}

// العروض المجانية من المستخدم
export const freePromotionsApi = {
  create: (body: { listingId: string; title: string; description?: string; endDate?: string }) =>
    req<{ promotion: any; message: string }>('/promotions/free', {
      method: 'POST',
      body:   JSON.stringify(body),
    }),
}

// البحث عن طبيب وإضافة طبيب جديد
export const publicDoctorsApi = {
  search: (name: string, specialty?: string) =>
    req<any[]>(`/doctors${buildQuery({ search: name, specialty })}`),

  create: (body: { name: string; specialty: string; phone?: string }) =>
    req<{ doctor: any }>('/doctors/public', { method: 'POST', body: JSON.stringify(body) }),

  addToClinic: (clinicId: string, doctorId: string, schedule: object) =>
    req<any>(`/clinics/${clinicId}/doctors`, {
      method: 'POST',
      body:   JSON.stringify({ doctorId, schedule }),
    }),
}
