import { useEffect, useState } from 'react'
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react'
import { adminApi, ApiError } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'
import { industryIconKeys } from '../../lib/icons.js'
import FormField, { inputClass } from '../../components/FormField.jsx'
import ImageUploader from '../../components/admin/ImageUploader.jsx'
import { Alert, Button, Card, PageHeader, Spinner } from '../../components/admin/ui.jsx'

const SECTIONS = [
  { key: 'hero', label: 'Homepage hero' },
  { key: 'about', label: 'About Us' },
  { key: 'mission_vision', label: 'Mission and vision' },
  { key: 'why_choose', label: 'Why choose us' },
  { key: 'equipment', label: 'Equipment and solutions' },
  { key: 'contact', label: 'Contact details' },
  { key: 'footer', label: 'Footer' },
  { key: 'social', label: 'Social media links' },
]

const BENEFIT_ICONS = ['shield', 'wallet', 'headset', 'truck', 'grid', 'briefcase']

// Plain text fields and their layout for each section.
const TEXT_FIELDS = {
  hero: [
    { key: 'line1', label: 'Heading, first line' },
    { key: 'line2', label: 'Heading, second line (red)' },
    { key: 'line3', label: 'Heading, third line (red)' },
    { key: 'description', label: 'Description', multiline: true },
  ],
  about: [
    { key: 'intro', label: 'Introduction', multiline: true },
    { key: 'whoWeAre', label: 'Who we are', multiline: true, hint: 'Add founding year, location and team details when approved.' },
    { key: 'whatWeDo', label: 'What we do', multiline: true },
    { key: 'businessApproach', label: 'Our business approach', multiline: true },
  ],
  mission_vision: [
    { key: 'mission', label: 'Mission', multiline: true },
    { key: 'vision', label: 'Vision', multiline: true },
  ],
  contact: [
    { key: 'phone', label: 'Phone number', hint: 'Shown on the site and in the header.' },
    { key: 'whatsapp', label: 'WhatsApp number', hint: 'Digits only, with country code, for example 918857854105.' },
    { key: 'email', label: 'Enquiry email' },
    { key: 'address', label: 'Business address', multiline: true },
    { key: 'hours', label: 'Business hours' },
  ],
  footer: [
    { key: 'intro', label: 'Company introduction', multiline: true },
    { key: 'copyrightHolder', label: 'Copyright holder name' },
  ],
}

function Textarea(props) {
  return <textarea rows={3} {...props} className={`${inputClass} resize-y`} />
}

function ListEditor({ items, onChange, newItem, addLabel, renderFields }) {
  const update = (index, patch) => onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  const move = (index, dir) => {
    const next = [...items]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }
  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-black/5 bg-[#FAFAFB] p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-[#5A5E66]">Item {index + 1}</p>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" aria-label="Move up" onClick={() => move(index, -1)} disabled={index === 0}><ArrowUp size={15} /></Button>
              <Button variant="ghost" size="sm" aria-label="Move down" onClick={() => move(index, 1)} disabled={index === items.length - 1}><ArrowDown size={15} /></Button>
              <Button variant="danger" size="sm" aria-label={`Remove item ${index + 1}`} onClick={() => onChange(items.filter((_, i) => i !== index))}><Trash2 size={14} /></Button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{renderFields(item, (patch) => update(index, patch))}</div>
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => onChange([...items, newItem])}><Plus size={15} /> {addLabel}</Button>
    </div>
  )
}

export default function ContentPage() {
  const { data, loading, error } = useAsync(() => adminApi.content.list(), [])
  const [active, setActive] = useState('hero')
  const [drafts, setDrafts] = useState(null)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null)

  useEffect(() => {
    if (data && !drafts) setDrafts(structuredClone(data))
  }, [data, drafts])

  if (loading || !drafts) return <Spinner label="Loading website content" />
  if (error) return <Alert>{error.message}</Alert>

  const draft = drafts[active] || {}
  const setDraft = (patch) => setDrafts((d) => ({ ...d, [active]: { ...(d[active] || {}), ...patch } }))

  async function save() {
    setSaving(true)
    setStatus(null)
    try {
      await adminApi.content.save(active, drafts[active])
      setStatus({ tone: 'success', text: `${SECTIONS.find((s) => s.key === active).label} saved. The website is updated.` })
    } catch (err) {
      const fields = err instanceof ApiError ? Object.values(err.fields || {}) : []
      setStatus({ tone: 'error', text: fields[0] || (err instanceof ApiError ? err.message : 'Could not save this section.') })
    } finally {
      setSaving(false)
    }
  }

  const fields = TEXT_FIELDS[active] || []

  return (
    <div className="space-y-6">
      <PageHeader title="Website content" description="Edit the wording shown on the website. Save each section when you are done." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Content sections" className="flex gap-2 overflow-x-auto lg:flex-col">
          {SECTIONS.map((section) => (
            <button
              key={section.key}
              type="button"
              aria-current={active === section.key ? 'page' : undefined}
              onClick={() => {
                setActive(section.key)
                setStatus(null)
              }}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-left text-[14.5px] font-medium transition-colors duration-200 ${active === section.key ? 'bg-charcoal text-white' : 'bg-white text-charcoal hover:bg-[#E9EBEF]'}`}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <Card className="p-6 sm:p-8">
          <h2 className="text-[19px] font-bold">{SECTIONS.find((s) => s.key === active).label}</h2>
          <div className="mt-6 grid grid-cols-1 gap-5">
            {fields.map((field) => (
              <FormField key={field.key} label={field.label} hint={field.hint}>
                {({ id, describedBy }) =>
                  field.multiline ? (
                    <Textarea id={id} aria-describedby={describedBy} value={draft[field.key] || ''} onChange={(e) => setDraft({ [field.key]: e.target.value })} />
                  ) : (
                    <input id={id} aria-describedby={describedBy} className={inputClass} value={draft[field.key] || ''} onChange={(e) => setDraft({ [field.key]: e.target.value })} />
                  )
                }
              </FormField>
            ))}

            {active === 'why_choose' && (
              <ListEditor
                items={draft.items || []}
                onChange={(items) => setDraft({ items })}
                newItem={{ icon: 'shield', title: '', description: '' }}
                addLabel="Add benefit"
                renderFields={(item, set) => (
                  <>
                    <FormField label="Icon">
                      {({ id }) => (
                        <select id={id} className={inputClass} value={item.icon} onChange={(e) => set({ icon: e.target.value })}>
                          {BENEFIT_ICONS.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                        </select>
                      )}
                    </FormField>
                    <FormField label="Title">
                      {({ id }) => <input id={id} className={inputClass} value={item.title} onChange={(e) => set({ title: e.target.value })} />}
                    </FormField>
                    <div className="md:col-span-2">
                      <FormField label="Description">
                        {({ id }) => <Textarea id={id} rows={2} value={item.description} onChange={(e) => set({ description: e.target.value })} />}
                      </FormField>
                    </div>
                  </>
                )}
              />
            )}

            {active === 'equipment' && (
              <ListEditor
                items={draft.items || []}
                onChange={(items) => setDraft({ items })}
                newItem={{ title: '', description: '', imageUrl: '', interest: '' }}
                addLabel="Add equipment"
                renderFields={(item, set) => (
                  <>
                    <FormField label="Title">
                      {({ id }) => <input id={id} className={inputClass} value={item.title} onChange={(e) => set({ title: e.target.value })} />}
                    </FormField>
                    <FormField label="Enquiry label" hint="Pre-filled in the enquiry form.">
                      {({ id }) => <input id={id} className={inputClass} value={item.interest || ''} onChange={(e) => set({ interest: e.target.value })} />}
                    </FormField>
                    <div className="md:col-span-2">
                      <FormField label="Description">
                        {({ id }) => <Textarea id={id} rows={2} value={item.description} onChange={(e) => set({ description: e.target.value })} />}
                      </FormField>
                    </div>
                    <div className="md:col-span-2">
                      <ImageUploader label="Image" value={item.imageUrl || ''} onChange={(url) => set({ imageUrl: url })} />
                    </div>
                  </>
                )}
              />
            )}

            {active === 'social' && (
              <ListEditor
                items={draft.links || []}
                onChange={(links) => setDraft({ links })}
                newItem={{ label: '', url: 'https://' }}
                addLabel="Add link"
                renderFields={(item, set) => (
                  <>
                    <FormField label="Label">
                      {({ id }) => <input id={id} className={inputClass} value={item.label} onChange={(e) => set({ label: e.target.value })} />}
                    </FormField>
                    <FormField label="URL" hint="Must start with https://">
                      {({ id }) => <input id={id} className={inputClass} value={item.url} onChange={(e) => set({ url: e.target.value })} />}
                    </FormField>
                  </>
                )}
              />
            )}

            {active === 'social' && (draft.links || []).length === 0 && (
              <p className="text-[14px] text-[#5A5E66]">No social links are shown until you add real profile URLs.</p>
            )}
          </div>

          {status && <Alert tone={status.tone === 'success' ? 'success' : 'error'} className="mt-6">{status.text}</Alert>}

          <div className="mt-8 flex justify-end">
            <Button loading={saving} onClick={save}>Save {SECTIONS.find((s) => s.key === active).label.toLowerCase()}</Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
