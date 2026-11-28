// src/components/layout/Footer.tsx
import { Link } from 'react-router-dom'
import Logo from '@/components/common/Logo'

export default function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-teal-100 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-8">

          {/* عن عافية */}
          <div>
            <div className="mb-3"><Logo className="h-8" color="#0B7B6B" /></div>
            <p className="text-sm text-gray-500 font-ibm leading-relaxed">
              دليلك الصحي الشامل في السودان. ابحث عن أقرب مركز صحي، مستشفى، أو صيدلية في ولايتك.
            </p>
          </div>

          {/* روابط سريعة */}
          <div>
            <h4 className="font-cairo font-semibold text-gray-700 mb-3">تصفح</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/health-centers" className="text-gray-500 hover:text-teal-600 transition-colors font-ibm">المراكز الصحية والمستشفيات</Link></li>
              <li><Link to="/pharmacies"     className="text-gray-500 hover:text-teal-600 transition-colors font-ibm">الصيدليات</Link></li>
              <li><Link to="/clinics"        className="text-gray-500 hover:text-teal-600 transition-colors font-ibm">العيادات والتخصصات</Link></li>
              <li><Link to="/search"         className="text-gray-500 hover:text-teal-600 transition-colors font-ibm">البحث المتقدم</Link></li>
            </ul>
          </div>

          {/* إضافة مكان */}
          <div>
            <h4 className="font-cairo font-semibold text-gray-700 mb-3">أضف مكانك</h4>
            <p className="text-sm text-gray-500 font-ibm mb-3">
              هل تملك مركزاً صحياً أو صيدلية؟ أضفه مجاناً ليظهر في الدليل.
            </p>
            <Link to="/submit" className="btn-primary text-sm inline-block">
              + أضف مكانك الآن
            </Link>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-xs text-gray-400 font-ibm">
            © {new Date().getFullYear()} عافية — afyh.io. جميع الحقوق محفوظة.
          </p>
          <p className="text-xs text-gray-400 font-ibm">
            صُنع بـ ❤️ للسودان
          </p>
        </div>
      </div>
    </footer>
  )
}
