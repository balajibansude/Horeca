import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { adminApi, ApiError } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'
import FormField, { inputClass } from '../../components/FormField.jsx'
import ImageUploader from '../../components/admin/ImageUploader.jsx'
import { Alert, Badge, Button, Card, EmptyState, Modal, PageHeader, Spinner, Toggle } from '../../components/admin/ui.jsx'

function CategoryForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    description: initial.description || '',
    imageUrl: initial.imageUrl || '',
    visible: initial.visible ?? true,
    sortOrder: initial.sortOrder ?? 0,
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setForm((c) => ({ ...c, [key]: value }))
    if (errors[key]) setErrors((c) => ({ ...c, [key]: undefined }))
  }

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.name.trim()) return setErrors({ name: 'Enter the category name.' })
    setSaving(true)
    const payload = { ...form, sortOrder: Number(form.sortOrder) || 0 }
    try {
      const saved = initial.id ? await adminApi.categories.update(initial.id, payload) : await adminApi.categories.create(payload)
      onSaved(saved)
    } catch (error) {
      setErrors(error instanceof ApiError ? error.fields || {} : {})
      setFormError(error instanceof ApiError ? error.message : 'The category could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <FormField label="Category name" required error={errors.name} className="md:col-span-2">
        {({ id, invalid, describedBy }) => (
          <input id={id} value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <FormField label="Description" error={errors.description} className="md:col-span-2" hint="Shown on the category card on the website.">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <div className="md:col-span-2">
        <ImageUploader label="Category image" value={form.imageUrl} onChange={(url) => set('imageUrl', url)} />
        {errors.imageUrl && <p role="alert" className="mt-2 text-[13px] text-brand-red">{errors.imageUrl}</p>}
      </div>
      <FormField label="Display order" error={errors.sortOrder}>
        {({ id, invalid, describedBy }) => (
          <input id={id} type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <div className="flex items-center">
        <Toggle checked={form.visible} onChange={(v) => set('visible', v)} label="Visible on the website" />
      </div>
      {formError && <Alert className="md:col-span-2">{formError}</Alert>}
      <div className="flex flex-wrap justify-end gap-3 md:col-span-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial.id ? 'Save changes' : 'Add category'}</Button>
      </div>
    </form>
  )
}

export default function CategoriesPage() {
  const [version, setVersion] = useState(0)
  const { data, loading, error } = useAsync(() => adminApi.categories.list(), [version])
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const reload = () => setVersion((v) => v + 1)

  async function toggleVisible(category, visible) {
    setActionError('')
    try {
      await adminApi.categories.update(category.id, { name: category.name, description: category.description, imageUrl: category.imageUrl, visible, sortOrder: category.sortOrder })
      reload()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function confirmDelete() {
    try {
      await adminApi.categories.remove(deleting.id)
      setNotice(`"${deleting.name}" was deleted.`)
    } catch (err) {
      setActionError(err.message)
    } finally {
      setDeleting(null)
      reload()
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Product categories appear on the homepage and in the catalogue filters."
        actions={<Button onClick={() => setEditing({})}><Plus size={17} aria-hidden="true" /> Add category</Button>}
      />
      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}
      {loading && <Spinner label="Loading categories" />}
      {error && <Alert>{error.message}</Alert>}
      {data && data.length === 0 && <EmptyState title="No categories yet">Add a category before creating products.</EmptyState>}

      {data && data.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[14.5px]">
              <thead className="bg-[#FAFAFB] text-[12px] font-semibold tracking-wide text-[#5A5E66] uppercase">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Products</th>
                  <th className="px-5 py-3">Visible</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.map((category) => (
                  <tr key={category.id} className="hover:bg-[#FAFAFB]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EEF0F3]">
                          {category.imageUrl ? <img src={category.imageUrl} alt="" className="size-full object-contain p-1" loading="lazy" /> : <span className="text-[10px] text-[#8A8E96]">No image</span>}
                        </span>
                        <div>
                          <p className="font-semibold text-charcoal">{category.name}</p>
                          <p className="text-[13px] text-[#6B6F76]">/{category.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3"><Badge>{category.productCount} product{category.productCount === 1 ? '' : 's'}</Badge></td>
                    <td className="px-5 py-3"><Toggle checked={category.visible} onChange={(v) => toggleVisible(category, v)} label={category.visible ? 'Shown' : 'Hidden'} /></td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setEditing(category)}><Pencil size={14} aria-hidden="true" /> Edit</Button>
                        <Button variant="danger" size="sm" onClick={() => setDeleting(category)} aria-label={`Delete ${category.name}`}><Trash2 size={14} aria-hidden="true" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit category' : 'Add category'} wide>
        {editing && (
          <CategoryForm
            key={editing.id ?? 'new'}
            initial={editing}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              setNotice('Category saved.')
              reload()
            }}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete category?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}>Delete category</Button>
          </>
        }
      >
        <p className="text-[15px] text-[#3B3E45]">
          “{deleting?.name}” will be deleted. Categories that still have products cannot be deleted; move or remove those products first.
        </p>
      </Modal>
    </div>
  )
}
