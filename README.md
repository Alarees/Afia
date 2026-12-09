# عافية (Afia) — الدليل الصحي السوداني

دليل صحي عربي لمراكز الصحة والمستشفيات والصيدليات والعيادات والأطباء في ولايات السودان الـ18. النطاق: `afyh.io`

## الهيكل (Turborepo monorepo)

| المسار | الوصف |
|---|---|
| `backend/` | Node.js + Express + Prisma (PostgreSQL) — الـ API تحت `/api/v1` |
| `packages/web/` | الواجهة العامة (React + Vite + Tailwind + Leaflet) |
| `packages/admin/` | لوحة الإدارة (React + Vite) |
| `packages/shared/` | الأنواع والثوابت والأدوات المشتركة — المصدر الوحيد، تستورده الواجهتان عبر `@/shared` |
| `packages/mobile/` | تطبيق Expo — لاحقاً |

## التشغيل محلياً

```bash
npm install
cp backend/.env.example backend/.env     # عدّل القيم (أسرار JWT، Cloudflare R2، قاعدة البيانات)
npm run db:migrate
npm run db:seed                          # يطبع كلمة مرور المدير إن لم تُحدد ADMIN_PASSWORD
npm run dev                              # backend:5000 · web:5173 · admin:5174
```

## ملاحظات أمنية
- لا ترفع `backend/.env` إلى Git أبداً (مستثنى في `.gitignore`).
- عيّن `ADMIN_PASSWORD` قبل `db:seed` في بيئة الإنتاج، وغيّر الكلمة بعد أول دخول.
