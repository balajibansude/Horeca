import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { adminApi, ApiError } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'
import FormField, { inputClass } from '../../components/FormField.jsx'
import ImageUploader from '../../components/admin/ImageUploader.jsx'
import { Alert, Badge, Button, Card, EmptyState, Modal, PageHeader, SearchInput, Spinner, Toggle } from '../../components/admin/ui.jsx'

const blankForm = {
  name: '',
  categoryId: '',
  shortDescription: '',
  description: '',
  featuresText: '',
  specsText: '',
  sizeCapacity: '',
  imageUrl: '',
  visible: true,
  specsVerified: false,
  sortOrder: 0,
}

const toForm = (product) => ({
  name: product.name,
  categoryId: product.categoryId ? String(product.categoryId) : '',
  shortDescription: product.shortDescription,
  description: product.description,
  featuresText: product.features.join('\n'),
  specsText: product.specs.map((s) => `${s.label}: ${s.value}`).join('\n'),
  sizeCapacity: product.sizeCapacity,
  imageUrl: product.imageUrl,
  visible: product.visible,
  specsVerified: product.specsVerified,
  sortOrder: product.sortOrder,
})

// One specification per line, written as "Label: value".
const parseSpecs = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const index = line.indexOf(':')
      return index === -1 ? { label: line, value: '' } : { label: line.slice(0, index).trim(), value: line.slice(index + 1).trim() }
    })

const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)

function toPayload(form) {
  return {
    name: form.name,
    categoryId: form.categoryId ? Number(form.categoryId) : null,
    shortDescription: form.shortDescription,
    description: form.description,
    features: lines(form.featuresText),
    specs: parseSpecs(form.specsText),
    sizeCapacity: form.sizeCapacity,
    imageUrl: form.imageUrl,
    visible: form.visible,
    specsVerified: form.specsVerified,
    sortOrder: Number(form.sortOrder) || 0,
  }
}

function ProductForm({ initial, categories, onSaved, onCancel }) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const set = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }
  const input = (key) => (e) => set(key, e.target.value)

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    const local = {}
    if (!form.name.trim()) local.name = 'Enter the product name.'
    if (form.name.length > 120) local.name = 'Product name must be 120 characters or fewer.'
    if (Object.keys(local).length) return setErrors(local)
    setSaving(true)
    try {
      const payload = toPayload(form)
      const saved = initial.id ? await adminApi.products.update(initial.id, payload) : await adminApi.products.create(payload)
      onSaved(saved)
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields || {})
        setFormError(error.message)
      } else setFormError('The product could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <FormField label="Product name" required error={errors.name} className="md:col-span-2">
        {({ id, invalid, describedBy }) => (
          <input id={id} value={form.name} onChange={input('name')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <FormField label="Category" error={errors.categoryId}>
        {({ id, invalid, describedBy }) => (
          <select id={id} value={form.categoryId} onChange={input('categoryId')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`}>
            <option value="">Uncategorised</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}
      </FormField>

      <FormField label="Size or capacity" error={errors.sizeCapacity} hint="Leave as [To be confirmed] until verified.">
        {({ id, invalid, describedBy }) => (
          <input id={id} value={form.sizeCapacity} onChange={input('sizeCapacity')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <FormField label="Short description" error={errors.shortDescription} className="md:col-span-2" hint="Shown on the product card (300 characters max).">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={2} value={form.shortDescription} onChange={input('shortDescription')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <FormField label="Full description" error={errors.description} className="md:col-span-2">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={4} value={form.description} onChange={input('description')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <FormField label="Key features" error={errors.features} hint="One feature per line.">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={5} value={form.featuresText} onChange={input('featuresText')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <FormField label="Specifications" error={errors.specs} hint="One per line as Label: value, for example Pad size: 17 inch.">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={5} value={form.specsText} onChange={input('specsText')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} font-mono text-[13.5px] ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <div className="md:col-span-2">
        <ImageUploader label="Product image" value={form.imageUrl} onChange={(url) => set('imageUrl', url)} />
        {errors.imageUrl && <p role="alert" className="mt-2 text-[13px] text-brand-red">{errors.imageUrl}</p>}
      </div>

      <FormField label="Display order" error={errors.sortOrder} hint="Lower numbers appear first.">
        {({ id, invalid, describedBy }) => (
          <input id={id} type="number" value={form.sortOrder} onChange={input('sortOrder')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>

      <div className="flex flex-col justify-center gap-4">
        <Toggle checked={form.visible} onChange={(v) => set('visible', v)} label="Visible on the website" />
        <Toggle checked={form.specsVerified} onChange={(v) => set('specsVerified', v)} label="Specifications verified" />
      </div>

      {formError && <Alert className="md:col-span-2">{formError}</Alert>}

      <div className="flex flex-wrap justify-end gap-3 md:col-span-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving}>
          {initial.id ? 'Save changes' : 'Add product'}
        </Button>
      </div>
    </form>
  )
}

export default function ProductsPage() {
  const [version, setVersion] = useState(0)
  const products = useAsync(() => adminApi.products.list(), [version])
  const categories = useAsync(() => adminApi.categories.list(), [version])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // null = closed; object = form initial values
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const reload = () => setVersion((v) => v + 1)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (products.data || []).filter((p) => !term || [p.name, p.category?.name, p.shortDescription].some((t) => t?.toLowerCase().includes(term)))
  }, [products.data, query])

  async function toggleVisible(product, visible) {
    setActionError('')
    try {
      await adminApi.products.update(product.id, { ...toPayload(toForm(product)), visible })
      reload()
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function confirmDelete() {
    try {
      await adminApi.products.remove(deleting.id)
      setNotice(`"${deleting.name}" was deleted.`)
      setDeleting(null)
      reload()
    } catch (error) {
      setActionError(error.message)
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Add, edit and publish products. Changes appear on the website straight away."
        actions={<Button onClick={() => setEditing({ ...blankForm, id: undefined })}><Plus size={17} aria-hidden="true" /> Add product</Button>}
      />

      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={query} onChange={setQuery} placeholder="Search products" />
        <p className="text-[14px] text-[#5A5E66]">{products.data ? `${filtered.length} of ${products.data.length} products` : ''}</p>
      </div>

      {products.loading && <Spinner label="Loading products" />}
      {products.error && <Alert>{products.error.message}</Alert>}

      {products.data && products.data.length === 0 && (
        <EmptyState title="No products yet">Use “Add product” to create the first one.</EmptyState>
      )}

      {products.data && products.data.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[14.5px]">
              <thead className="bg-[#FAFAFB] text-[12px] font-semibold tracking-wide text-[#5A5E66] uppercase">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Specs</th>
                  <th className="px-5 py-3">Visible</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filtered.map((product) => (
                  <tr key={product.id} className="transition-colors hover:bg-[#FAFAFB]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EEF0F3]">
                          {product.imageUrl ? <img src={product.imageUrl} alt="" className="size-full object-contain p-1" loading="lazy" /> : <span className="text-[10px] text-[#8A8E96]">No image</span>}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-charcoal">{product.name}</p>
                          <p className="truncate text-[13px] text-[#6B6F76]">{product.shortDescription}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[#3B3E45]">{product.category?.name || <span className="text-[#8A8E96]">Uncategorised</span>}</td>
                    <td className="px-5 py-3">{product.specsVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Pending</Badge>}</td>
                    <td className="px-5 py-3">
                      <Toggle checked={product.visible} onChange={(v) => toggleVisible(product, v)} label={product.visible ? 'Shown' : 'Hidden'} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setEditing({ ...toForm(product), id: product.id })}>
                          <Pencil size={14} aria-hidden="true" /> Edit
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => setDeleting(product)} aria-label={`Delete ${product.name}`}>
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit product' : 'Add product'} description="Required fields are marked with *." wide>
        {editing && (
          <ProductForm
            key={editing.id ?? 'new'}
            initial={editing}
            categories={categories.data || []}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              setNotice('Product saved.')
              reload()
            }}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete product?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}>Delete product</Button>
          </>
        }
      >
        <p className="text-[15px] text-[#3B3E45]">
          “{deleting?.name}” will be removed from the website and the dashboard. Enquiries that mention it are kept.
        </p>
      </Modal>
    </div>
  )
}
