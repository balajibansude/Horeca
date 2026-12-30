import { useEffect, useMemo, useState } from 'react'
import { Mail, MessageCircle, Phone, Trash2 } from 'lucide-react'
import { adminApi } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'
import { Alert, Badge, Button, Card, EmptyState, formatDate, Modal, PageHeader, SearchInput, Spinner } from '../../components/admin/ui.jsx'

const STATUSES = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'completed', label: 'Completed' },
]
const STATUS_TONE = { pending: 'amber', contacted: 'blue', completed: 'green' }

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-[12.5px] font-semibold tracking-wide text-[#6B6F76] uppercase">{label}</dt>
      <dd className="mt-1 text-[15px] whitespace-pre-wrap text-charcoal">{children || <span className="text-[#8A8E96]">Not provided</span>}</dd>
    </div>
  )
}

export default function EnquiriesPage() {
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [version, setVersion] = useState(0)
  const [selected, setSelected] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const list = useAsync(() => adminApi.enquiries.list({ status: status === 'all' ? '' : status, q: query.trim() }), [version, status, query])
  const reload = () => setVersion((v) => v + 1)

  // Keep the open detail in sync with the latest data.
  const current = useMemo(() => (selected && list.data?.find((e) => e.id === selected.id)) || selected, [list.data, selected])

  useEffect(() => {
    if (selected) setConfirmDelete(false)
  }, [selected?.id])

  async function changeStatus(enquiry, next) {
    setActionError('')
    try {
      const updated = await adminApi.enquiries.setStatus(enquiry.id, next)
      setSelected(updated)
      setNotice(`Enquiry from ${enquiry.fullName} marked as ${next}.`)
      reload()
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function remove() {
    try {
      await adminApi.enquiries.remove(current.id)
      setSelected(null)
      setNotice('Enquiry deleted.')
      reload()
    } catch (error) {
      setActionError(error.message)
    }
  }

  const digits = (value) => String(value || '').replace(/\D/g, '')

  return (
    <div className="space-y-6">
      <PageHeader title="Enquiries" description="Customer enquiries from the website, newest first. Update the status as you follow up." />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {STATUSES.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={status === item.value}
              onClick={() => setStatus(item.value)}
              className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-colors duration-200 ${status === item.value ? 'bg-charcoal text-white' : 'bg-white text-charcoal hover:bg-[#E9EBEF]'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Search name, company, phone or product" />
      </div>

      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}
      {list.loading && <Spinner label="Loading enquiries" />}
      {list.error && <Alert>{list.error.message}</Alert>}
      {list.data && list.data.length === 0 && (
        <EmptyState title="No enquiries found">{query || status !== 'all' ? 'Try a different filter.' : 'Enquiries from the website will appear here.'}</EmptyState>
      )}

      {list.data && list.data.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-[14.5px]">
              <thead className="bg-[#FAFAFB] text-[12px] font-semibold tracking-wide text-[#5A5E66] uppercase">
                <tr>
                  <th className="px-5 py-3">Received</th>
                  <th className="px-5 py-3">Name and company</th>
                  <th className="px-5 py-3">Interested in</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {list.data.map((enquiry) => (
                  <tr key={enquiry.id} className="cursor-pointer transition-colors hover:bg-[#FAFAFB]" onClick={() => setSelected(enquiry)}>
                    <td className="px-5 py-3 text-[13.5px] text-[#5A5E66]">{formatDate(enquiry.createdAt)}</td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-charcoal">{enquiry.fullName}</p>
                      <p className="text-[13px] text-[#6B6F76]">{enquiry.company || enquiry.phone}</p>
                    </td>
                    <td className="max-w-[260px] truncate px-5 py-3 text-[#3B3E45]">{enquiry.productName || enquiry.interest || 'General enquiry'}</td>
                    <td className="px-5 py-3"><Badge tone={STATUS_TONE[enquiry.status]}>{enquiry.status}</Badge></td>
                    <td className="px-5 py-3 text-right">
                      <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); setSelected(enquiry) }}>Open</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(current)} onClose={() => setSelected(null)} title={current ? `Enquiry from ${current.fullName}` : ''} description={current ? `Received ${formatDate(current.createdAt)}` : ''} wide>
        {current && (
          <div className="space-y-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[current.status]}>Status: {current.status}</Badge>
              <Badge>{current.source === 'product' ? 'Product enquiry' : 'Contact form'}</Badge>
            </div>

            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Full name">{current.fullName}</Field>
              <Field label="Company">{current.company}</Field>
              <Field label="Phone"><a className="text-brand-red hover:underline" href={`tel:${current.phone}`}>{current.phone}</a></Field>
              <Field label="Email">{current.email && <a className="text-brand-red hover:underline" href={`mailto:${current.email}`}>{current.email}</a>}</Field>
              <Field label="Product">{current.productName}</Field>
              <Field label="Interested in">{current.interest}</Field>
              <div className="sm:col-span-2">
                <Field label="Message">{current.message}</Field>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              <a href={`tel:${current.phone}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-[#CFD3DA] px-4 text-[14px] font-semibold text-charcoal hover:border-charcoal"><Phone size={16} aria-hidden="true" /> Call</a>
              {digits(current.phone) && (
                <a href={`https://wa.me/${digits(current.phone)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#CFD3DA] px-4 text-[14px] font-semibold text-charcoal hover:border-charcoal"><MessageCircle size={16} aria-hidden="true" /> WhatsApp</a>
              )}
              {current.email && (
                <a href={`mailto:${current.email}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-[#CFD3DA] px-4 text-[14px] font-semibold text-charcoal hover:border-charcoal"><Mail size={16} aria-hidden="true" /> Email</a>
              )}
            </div>

            <div className="rounded-xl bg-[#FAFAFB] p-5">
              <p className="text-[13px] font-semibold text-charcoal">Update status</p>
              <div role="group" aria-label="Enquiry status" className="mt-3 flex flex-wrap gap-2">
                {['pending', 'contacted', 'completed'].map((next) => (
                  <Button key={next} size="sm" variant={current.status === next ? 'dark' : 'secondary'} onClick={() => changeStatus(current, next)} aria-pressed={current.status === next}>
                    {next.charAt(0).toUpperCase() + next.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-5">
              {confirmDelete ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-[14px] text-[#3B3E45]">Delete this enquiry permanently?</p>
                  <Button variant="danger" size="sm" onClick={remove}>Yes, delete</Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Keep it</Button>
                </div>
              ) : (
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}><Trash2 size={15} aria-hidden="true" /> Delete enquiry</Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
