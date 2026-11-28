// packages/shared/src/utils/api-client.ts
// fetch موحّد يُستخدم في الويب ولوحة الإدارة (Vite) وتطبيق الموبايل (Expo)

type EnvBag = Record<string, string | undefined> | undefined

const viteEnv = (import.meta as unknown as { env?: EnvBag }).env
const nodeEnv: EnvBag =
  typeof process !== 'undefined' ? (process as unknown as { env?: EnvBag }).env : undefined

const BASE_URL: string =
  viteEnv?.VITE_API_URL ?? nodeEnv?.EXPO_PUBLIC_API_URL ?? '/api/v1'


let _getToken: () => string | null = () =>
  typeof localStorage !== 'undefined' ? localStorage.getItem('accessToken') : null

export function setTokenGetter(fn: () => string | null) {
  _getToken = fn
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = _getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw { status: res.status, message: data?.message ?? 'حدث خطأ', errors: data?.errors }
  return data as T
}

async function upload<T>(path: string, formData: FormData): Promise<T> {
  const token = _getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw { status: res.status, message: data?.message }
  return data as T
}

export const apiClient = {
  get:    <T>(path: string)                 => request<T>(path),
  post:   <T>(path: string, body: unknown)  => request<T>(path, { method: 'POST',   body: JSON.stringify(body) }),
  put:    <T>(path: string, body: unknown)  => request<T>(path, { method: 'PUT',    body: JSON.stringify(body) }),
  patch:  <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH',  body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string)                 => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData) => upload<T>(path, form),
  buildQuery(params: Record<string, string | number | boolean | undefined>): string {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== null) q.set(k, String(v))
    }
    const s = q.toString()
    return s ? `?${s}` : ''
  },
}

export default apiClient
