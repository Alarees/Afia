import { listingPath } from '../../lib/listingPath'
// src/components/common/ListingCard.tsx
import { Link } from 'react-router-dom'
import { ListingInList } from '@/shared/index'
import { getCategoryLabel, getCategoryIcon } from '@/shared/index'

interface Props {
  listing: ListingInList
}

export default function ListingCard({ listing }: Props) {
  const isOpen = listing.isAvailableNow

  return (
    <Link to={listingPath(listing)} className="card block p-4 hover:border-teal-300 group">

      {/* الشعار والاسم */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center shrink-0 text-2xl group-hover:bg-teal-100 transition-colors">
          {listing.logoUrl
            ? <img src={listing.logoUrl} alt={listing.name} className="w-10 h-10 object-contain rounded-lg" />
            : getCategoryIcon(listing.category)
          }
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-cairo font-bold text-gray-800 text-sm leading-tight line-clamp-2 group-hover:text-teal-700 transition-colors">
            {listing.name}
          </h3>
          {(listing.state || listing.city) && (
            <p className="text-xs text-gray-400 mt-0.5 font-ibm">
              📍 {[listing.city?.nameAr, listing.state?.nameAr].filter(Boolean).join(' — ')}
            </p>
          )}
        </div>
      </div>

      {/* الشارات */}
      <div className="flex flex-wrap gap-1.5">
        <span className="badge badge-teal text-xs">
          {getCategoryIcon(listing.category)} {getCategoryLabel(listing.category)}
        </span>

        {listing.clinicsCount > 0 && (
          <span className="badge badge-purple text-xs">
            🩺 {listing.clinicsCount} تخصص
          </span>
        )}

        {listing.clinics?.length > 0 && (
          <span className={`badge text-xs ${isOpen ? 'badge-green' : 'badge-gray'}`}>
            {isOpen ? '🟢 مفتوح' : '🔴 مغلق'}
          </span>
        )}
      </div>
    </Link>
  )
}
