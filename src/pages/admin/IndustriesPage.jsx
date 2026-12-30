import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { adminApi, ApiError } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'
import { industryIconKeys } from '../../lib/icons.js'
import FormField, { inputClass } from '../../components/FormField.jsx'
import ImageUploader from '../../components/admin/ImageUploader.jsx'
import { Alert, Button, Card, EmptyState, Modal, PageHeader, Spinner, Toggle } from '../../components/admin/ui.jsx'

const ICON_LABELS = {
  building: 'Building', hotel: 'Hotel', hospital: 'Hospital', utensils: 'Food', briefcase: 'Office', factory: 'Factory',
  package: 'Packaging', flask: 'Chemical', store: 'Store', school: 'School',
}

function IndustryForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    description: initial.description || '',
    icon: initial.icon || 'building',
    solutionsText: (initial.solutions || []).join('\n'),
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
    if (!form.name.trim()) return setErrors({ name: 'Enter the industry name.' })
    const payload = {
      name: form.name,
      description: form.description,
      icon: form.icon,
      solutions: form.solutionsText.split('\n').map((l) => l.trim()).filter(Boolean),
      imageUrl: form.imageUrl,
      visible: form.visible,
      sortOrder: Number(form.sortOrder) || 0,
    }
    setSaving(true)
    try {
      const saved = initial.id ? await adminApi.industries.update(initial.id, payload) : await adminApi.industries.create(payload)
      onSaved(saved)
    } catch (error) {
      setErrors(error instanceof ApiError ? error.fields || {} : {})
      setFormError(error instanceof ApiError ? error.message : 'The industry could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <FormField label="Industry name" required error={errors.name} className="md:col-span-2">
        {({ id, invalid, describedBy }) => (
          <input id={id} value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <FormField label="Icon" error={errors.icon}>
        {({ id, invalid, describedBy }) => (
          <select id={id} value={form.icon} onChange={(e) => set('icon', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`}>
            {industryIconKeys.map((key) => (
              <option key={key} value={key}>{ICON_LABELS[key] || key}</option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Display order" error={errors.sortOrder}>
        {({ id, invalid, describedBy }) => (
          <input id={id} type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <FormField label="Short explanation" error={errors.description} className="md:col-span-2">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <FormField label="Relevant solutions" error={errors.solutions} className="md:col-span-2" hint="One solution per line (up to 10).">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={4} value={form.solutionsText} onChange={(e) => set('solutionsText', e.target.value)} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
        )}
      </FormField>
      <div className="md:col-span-2">
        <ImageUploader label="Optional image (replaces the icon)" value={form.imageUrl} onChange={(url) => set('imageUrl', url)} />
      </div>
      <div className="flex items-center">
        <Toggle checked={form.visible} onChange={(v) => set('visible', v)} label="Visible on the website" />
      </div>
      {formError && <Alert className="md:col-span-2">{formError}</Alert>}
      <div className="flex flex-wrap justify-end gap-3 md:col-span-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial.id ? 'Save changes' : 'Add industry'}</Button>
      </div>
    </form>
  )
}

export default function IndustriesPage() {
  const [version, setVersion] = useState(0)
  const { data, loading, error } = useAsync(() => adminApi.industries.list(), [version])
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const reload = () => setVersion((v) => v + 1)

  async function toggleVisible(industry, visible) {
    setActionError('')
    try {
      await adminApi.industries.update(industry.id, { ...industry, visible, solutions: industry.solutions })
      reload()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function confirmDelete() {
    try {
      await adminApi.industries.remove(deleting.id)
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
        title="Industries"
        description="The industries section on the homepage. Each one lists the solutions that suit it."
        actions={<Button onClick={() => setEditing({})}><Plus size={17} aria-hidden="true" /> Add industry</Button>}
      />
      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}
      {loading && <Spinner label="Loading industries" />}
      {error && <Alert>{error.message}</Alert>}
      {data && data.length === 0 && <EmptyState title="No industries yet">Add the first industry to show it on the website.</EmptyState>}

      {data && data.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {data.map((industry) => (
            <Card key={industry.id} className="flex flex-col gap-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-bold text-charcoal">{industry.name}</h2>
                  <p className="mt-1 text-[13px] text-[#6B6F76]">Icon: {ICON_LABELS[industry.icon] || industry.icon}</p>
                </div>
                <Toggle checked={industry.visible} onChange={(v) => toggleVisible(industry, v)} label={industry.visible ? 'Shown' : 'Hidden'} />
              </div>
              <p className="line-clamp-2 text-[14.5px] text-[#4A4D54]">{industry.description}</p>
              <div className="mt-auto flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setEditing(industry)}><Pencil size={14} aria-hidden="true" /> Edit</Button>
                <Button variant="danger" size="sm" onClick={() => setDeleting(industry)} aria-label={`Delete ${industry.name}`}><Trash2 size={14} aria-hidden="true" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit industry' : 'Add industry'} wide>
        {editing && (
          <IndustryForm
            key={editing.id ?? 'new'}
            initial={editing}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null)
              setNotice('Industry saved.')
              reload()
            }}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete industry?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}>Delete industry</Button>
          </>
        }
      >
        <p className="text-[15px] text-[#3B3E45]">“{deleting?.name}” will be removed from the website.</p>
      </Modal>
    </div>
  )
}
