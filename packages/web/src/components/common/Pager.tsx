import ReactPaginate from 'react-paginate'

const LINK = 'block min-w-10 text-center px-3 py-2 rounded-xl border border-teal-100 bg-white text-teal-700 hover:bg-teal-50 cursor-pointer'

interface Props {
  page: number
  pageCount: number
  href: (n: number) => string   // روابط حقيقية لمحركات البحث
  onChange: (n: number) => void
}

export default function Pager({ page, pageCount, href, onChange }: Props) {
  if (pageCount <= 1) return null
  return (
    <ReactPaginate
      pageCount={pageCount}
      forcePage={Math.min(page, pageCount) - 1}
      onPageChange={({ selected }) => onChange(selected + 1)}
      hrefBuilder={href}
      pageRangeDisplayed={2}
      marginPagesDisplayed={1}
      previousLabel="السابق"
      nextLabel="التالي"
      breakLabel="…"
      containerClassName="flex flex-wrap items-center justify-center gap-1 mt-8 font-cairo text-sm"
      pageLinkClassName={LINK}
      previousLinkClassName={LINK}
      nextLinkClassName={LINK}
      breakLinkClassName="px-2 text-gray-400"
      activeLinkClassName="!bg-teal-500 !text-white !border-teal-500"
      disabledClassName="opacity-40 pointer-events-none"
    />
  )
}
