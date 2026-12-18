// src/lib/api.ts

// في التطوير: '' ويُوجَّه /api عبر proxy في Vite.
// في الإنتاج: يُضبط VITE_API_URL على رابط الـ API (مثال: https://api.afyh.io)
const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const BASE = `${API_ORIGIN}/api/v1`

function getToken() {
  return localStorage.getItem('admin_token')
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
  if (!res.ok) throw { status: res.status, message: data?.message ?? 'حدث خطأ' }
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

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    req<{ user: any; accessToken: string }>('/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
  me: () => req<any>('/auth/me'),
}

// Dashboard
export const dashboardApi = {
  get: () => req<{
    stats: {
      totalListings: number; pendingListings: number; approvedListings: number
      totalPharmacies: number; activePromotions: number; totalUsers: number
    }
    recentPending: any[]
  }>('/admin/dashboard'),
}

// Listings
export const listingsApi = {
  // عام: المراكز المعتمدة فقط (للبحث في نماذج الإضافة)
  getAll:     (params: Record<string, any> = {}) =>
    req<{ data: any[]; pagination: any }>(`/listings${buildQuery(params)}`),
  // الأدمن: كل الحالات مع فلاتر الحالة والفئة والولاية والترقيم
  getAdminAll: (params: Record<string, any> = {}) =>
    req<{ data: any[]; pagination: any }>(`/admin/listings${buildQuery(params)}`),
  getPending: () => req<any[]>('/admin/pending'),
  approve:    (id: string, note?: string) =>
    req<any>(`/admin/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ note }) }),
  reject:     (id: string, note: string) =>
    req<any>(`/admin/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ note }) }),
  delete:     (id: string) =>
    req<any>(`/listings/${id}`, { method: 'DELETE' }),
}

// Clinics
export const clinicsApi = {
  getByListing: (listingId: string) => req<any[]>(`/clinics?listingId=${listingId}`),
  create:       (body: { listingId: string; name: string; specialty: string }) =>
    req<any>('/clinics', { method: 'POST', body: JSON.stringify(body) }),
  delete:       (id: string) => req<any>(`/clinics/${id}`, { method: 'DELETE' }),
  facebookDraft:   (id: string) => req<any>(`/clinics/${id}/facebook/draft`),
  facebookPublish: (id: string, message: string) =>
    req<any>(`/clinics/${id}/facebook`, { method: 'POST', body: JSON.stringify({ message }) }),
  addDoctor:    (clinicId: string, doctorId: string, schedule: object) =>
    req<any>(`/clinics/${clinicId}/doctors`, {
      method: 'POST', body: JSON.stringify({ doctorId, schedule }),
    }),
  removeDoctor: (clinicId: string, doctorId: string) =>
    req<any>(`/clinics/${clinicId}/doctors/${doctorId}`, { method: 'DELETE' }),
  updateDoctorSchedule: (clinicId: string, doctorId: string, schedule: object) =>
    req<any>(`/clinics/${clinicId}/doctors/${doctorId}`, {
      method: 'PUT', body: JSON.stringify({ schedule }),
    }),
}

// Doctors
export const doctorsApi = {
  getAll:  (params: Record<string, any> = {}) => req<any[]>(`/admin/doctors${buildQuery(params)}`),
  create:  (body: { name: string; specialty: string; phone?: string }) =>
    req<any>('/doctors', { method: 'POST', body: JSON.stringify(body) }),
  update:  (id: string, body: Partial<{ name: string; specialty: string; phone: string }>) =>
    req<any>(`/doctors/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  delete:  (id: string) => req<any>(`/doctors/${id}`, { method: 'DELETE' }),
}

// Promotions
export const promotionsApi = {
  getAll:  () => req<any[]>('/admin/promotions'),
  create:  (body: {
    listingId: string; title: string; description?: string
    type: string; startDate?: string; endDate?: string
  }) => req<any>('/promotions', { method: 'POST', body: JSON.stringify(body) }),
  toggle:  (id: string) => req<any>(`/promotions/${id}/toggle`, { method: 'PATCH' }),
  delete:  (id: string) => req<any>(`/promotions/${id}`, { method: 'DELETE' }),
}

// Users
export const usersApi = {
  getAll: () => req<any[]>('/admin/users'),
}

// Geo
export const geoApi = {
  getStates: () =>
    req<{ id: string; nameAr: string; nameEn: string; _count: { listings: number } }[]>('/search/states'),
  getCities: (stateId: string) =>
    req<{ id: string; nameAr: string }[]>(`/search/cities/${stateId}`),
}

// Clinics — الحصول على جميع العيادات مع فلتر
export const clinicsAllApi = {
  getAll: (params: Record<string, any> = {}) =>
    req<any[]>(`/admin/clinics${buildQuery(params)}`),
}
