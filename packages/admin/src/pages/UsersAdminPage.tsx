// src/pages/UsersAdminPage.tsx
import { useQuery } from '@tanstack/react-query'
import { usersApi } from '@/lib/api'
import { PageHeader } from '@/components/common/StatusBadge'
import Table from '@/components/common/Table'

export default function UsersAdminPage() {
  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn:  usersApi.getAll,
  })

  return (
    <div className="p-6 max-w-5xl">
      <PageHeader
        title="👥 المستخدمون"
        subtitle={`${users?.length ?? 0} مستخدم مسجّل`}
      />

      <Table
        keyField="id"
        loading={isLoading}
        data={users ?? []}
        emptyText="لا يوجد مستخدمون"
        columns={[
          {
            key: 'name', header: 'المستخدم',
            render: row => (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center font-cairo font-bold text-teal-700 text-sm shrink-0">
                  {row.name?.[0]}
                </div>
                <div>
                  <p className="font-cairo font-semibold text-gray-800 text-sm">{row.name}</p>
                  <p className="text-xs text-gray-400 font-ibm">{row.email}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'phone', header: 'الهاتف', width: '130px',
            render: row => <span className="font-ibm text-sm">{row.phone ?? '—'}</span>,
          },
          {
            key: 'role', header: 'الدور', width: '90px',
            render: row => (
              <span className={`text-xs px-2.5 py-1 rounded-full font-cairo font-semibold ${
                row.role === 'ADMIN'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {row.role === 'ADMIN' ? '⚙️ أدمن' : '👤 عام'}
              </span>
            ),
          },
          {
            key: '_count', header: 'الطلبات', width: '80px',
            render: row => (
              <span className="font-cairo font-semibold text-gray-700 text-sm">
                {row._count?.submittedListings ?? 0}
              </span>
            ),
          },
          {
            key: 'createdAt', header: 'تاريخ التسجيل', width: '110px',
            render: row => (
              <span className="font-ibm text-xs text-gray-400">
                {new Date(row.createdAt).toLocaleDateString('ar-SD')}
              </span>
            ),
          },
        ]}
      />
    </div>
  )
}
