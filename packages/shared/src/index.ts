// packages/shared/src/index.ts
// نقطة التصدير الرئيسية — كل الـ packages تستورد من هنا

// ── Enums ──────────────────────────────────────────────
export * from './types/enums'

// ── Models (TypeScript Interfaces) ────────────────────
export * from './types/models'

// ── API Types (Request / Response shapes) ─────────────
export * from './types/api'

// ── Constants ──────────────────────────────────────────
export * from './constants/specialties'
export * from './constants/categories'

// ── Utils ──────────────────────────────────────────────
export * from './utils/schedule'
export * from './utils/format'
export * from './utils/validators'
export { apiClient, setTokenGetter } from './utils/api-client'
export { default as apiClientDefault } from './utils/api-client'
