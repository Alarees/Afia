import { useDocumentMeta } from '../lib/useDocumentMeta'
// src/pages/NotFoundPage.tsx
import { Link, useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  useDocumentMeta('الصفحة غير موجودة — عافية')
  const navigate = useNavigate()

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="font-cairo font-extrabold text-8xl text-teal-100 mb-2 select-none">
          404
        </p>
        <h1 className="font-cairo font-bold text-2xl text-gray-700 mb-3">
          الصفحة غير موجودة
        </h1>
        <p className="text-gray-400 font-ibm text-sm mb-8 leading-relaxed">
          يبدو أن الصفحة التي تبحث عنها غير موجودة أو تم نقلها.
          ابحث عن مركز صحي أو صيدلية في دليل عافية.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-primary">
            🏠 العودة للرئيسية
          </Link>
          <button
            onClick={() => navigate(-1)}
            className="btn-outline"
          >
            ← الصفحة السابقة
          </button>
        </div>
      </div>
    </div>
  )
}
