// src/components/common/SpecialtyGrid.tsx
import { MedicalSpecialty } from '@/shared/index'
import { SPECIALTY_META, SPECIALTY_OPTIONS } from '@/shared/index'

interface Props {
  selected?: MedicalSpecialty
  counts?:   Record<string, number>
  onSelect:  (specialty: MedicalSpecialty | undefined) => void
}

export default function SpecialtyGrid({ selected, counts, onSelect }: Props) {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-2">
      {SPECIALTY_OPTIONS.map(({ value, label, icon }) => {
        const count  = counts?.[value]
        const active = selected === value
        return (
          <button
            key={value}
            onClick={() => onSelect(active ? undefined : value)}
            className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border transition-all duration-150 text-center ${
              active
                ? 'bg-teal-500 border-teal-500 text-white shadow-md scale-105'
                : 'bg-white border-gray-200 text-gray-600 hover:border-teal-300 hover:bg-teal-50'
            }`}
          >
            <span className="text-xl leading-none">{icon}</span>
            <span className="text-xs font-cairo leading-tight line-clamp-2">{label}</span>
            {count !== undefined && (
              <span className={`text-xs font-ibm ${active ? 'text-teal-100' : 'text-gray-400'}`}>
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
