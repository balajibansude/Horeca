import { Link } from 'react-router-dom'
import { Boxes, Factory, Inbox, Package } from 'lucide-react'
import { adminApi } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'
import { Alert, Badge, Card, formatDate, PageHeader, Spinner } from '../../components/admin/ui.jsx'

const STATUS_TONE = { pending: 'amber', contacted: 'blue', completed: 'green' }

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13.5px] font-medium text-[#5A5E66]">{label}</p>
          <p className="mt-2 text-[32px] leading-none font-bold text-charcoal tabular-nums">{value}</p>
          {hint && <p className="mt-2 text-[12.5px] text-[#6B6F76]">{hint}</p>}
        </div>
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
    </Card>
  )
}

export default function OverviewPage() {
  const { data, loading, error } = useAsync(() => adminApi.stats(), [])

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" description="Live figures from the website database." />

      {loading && <Spinner label="Loading figures" />}
      {error && <Alert>{error.message}</Alert>}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Package} label="Total products" value={data.totalProducts} hint={`${data.visibleProducts} visible on the website`} />
            <Stat icon={Boxes} label="Total categories" value={data.totalCategories} />
            <Stat icon={Factory} label="Industries" value={data.totalIndustries} />
            <Stat icon={Inbox} label="Total enquiries" value={data.totalEnquiries} hint={`${data.pendingEnquiries} pending`} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
                <h2 className="text-[16px] font-bold">Recent enquiries</h2>
                <Link to="/admin/dashboard/enquiries" className="text-[14px] font-semibold text-brand-red hover:underline">View all</Link>
              </div>
              {data.recentEnquiries.length === 0 ? (
                <p className="px-6 py-10 text-center text-[14.5px] text-[#5A5E66]">No enquiries yet. They will appear here when visitors submit the form.</p>
              ) : (
                <ul className="divide-y divide-black/5">
                  {data.recentEnquiries.map((enquiry) => (
                    <li key={enquiry.id}>
                      <Link to="/admin/dashboard/enquiries" className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-light-grey">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-charcoal">{enquiry.fullName}</p>
                          <p className="truncate text-[13.5px] text-[#5A5E66]">{enquiry.productName || enquiry.interest || 'General enquiry'} · {formatDate(enquiry.createdAt)}</p>
                        </div>
                        <Badge tone={STATUS_TONE[enquiry.status]}>{enquiry.status}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
                <h2 className="text-[16px] font-bold">Recently added products</h2>
                <Link to="/admin/dashboard/products" className="text-[14px] font-semibold text-brand-red hover:underline">Manage products</Link>
              </div>
              {data.recentProducts.length === 0 ? (
                <p className="px-6 py-10 text-center text-[14.5px] text-[#5A5E66]">No products yet.</p>
              ) : (
                <ul className="divide-y divide-black/5">
                  {data.recentProducts.map((product) => (
                    <li key={product.id} className="flex items-center justify-between gap-4 px-6 py-4">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-charcoal">{product.name}</p>
                        <p className="truncate text-[13.5px] text-[#5A5E66]">{product.category?.name || 'Uncategorised'} · added {formatDate(product.createdAt)}</p>
                      </div>
                      <Badge tone={product.visible ? 'green' : 'neutral'}>{product.visible ? 'Visible' : 'Hidden'}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
