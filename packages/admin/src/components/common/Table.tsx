// src/components/common/Table.tsx
interface Column<T> {
  key:     string
  header:  string
  render?: (row: T) => React.ReactNode
  width?:  string
}

interface Props<T> {
  columns:   Column<T>[]
  data:      T[]
  keyField:  keyof T
  loading?:  boolean
  emptyText?: string
}

export default function Table<T>({ columns, data, keyField, loading, emptyText = 'لا توجد بيانات' }: Props<T>) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-right font-cairo font-semibold text-gray-600 text-xs"
                  style={col.width ? { width: col.width } : {}}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map(col => (
                    <td key={col.key} className="px-4 py-3">
                      <div className="h-4 bg-gray-100 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-gray-400 font-ibm text-sm">
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map(row => (
                <tr key={String(row[keyField])} className="hover:bg-gray-50 transition-colors">
                  {columns.map(col => (
                    <td key={col.key} className="px-4 py-3 text-gray-700 font-ibm">
                      {col.render ? col.render(row) : String((row as any)[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
