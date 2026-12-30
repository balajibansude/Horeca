import { useId, useState } from 'react'
import { ImagePlus, Trash2, Loader2 } from 'lucide-react'
import { adminApi, ApiError } from '../../lib/api.js'
import { Button } from './ui.jsx'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** Uploads one image through the API and hands back its server path. */
export default function ImageUploader({ value, onChange, label = 'Image', hint = 'JPEG, PNG or WebP, up to 5 MB.' }) {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (!TYPES.includes(file.type)) return setError('Choose a JPEG, PNG or WebP image.')
    if (file.size > MAX_BYTES) return setError('The image is larger than 5 MB.')
    setBusy(true)
    try {
      const { url } = await adminApi.upload(file)
      onChange(url)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The image could not be uploaded.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13.5px] font-semibold text-charcoal">{label}</span>
      <div className="flex flex-col gap-4 rounded-xl border border-dashed border-[#C9CDD4] bg-[#FAFAFB] p-4 sm:flex-row sm:items-center">
        <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white sm:w-36">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-contain p-2" />
          ) : (
            <span className="text-[12.5px] text-[#8A8E96]">No image</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-[12.5px] text-[#6B6F76]">{hint}</p>
          <div className="flex flex-wrap gap-2">
            <label htmlFor={id} className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#CFD3DA] bg-white px-3.5 text-[13.5px] font-semibold text-charcoal transition-colors hover:border-charcoal ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
              {value ? 'Replace image' : 'Upload image'}
            </label>
            <input id={id} type="file" accept={TYPES.join(',')} className="sr-only" onChange={handleFile} disabled={busy} />
            {value && (
              <Button variant="ghost" size="sm" onClick={() => onChange('')}>
                <Trash2 size={15} aria-hidden="true" /> Remove
              </Button>
            )}
          </div>
          {error && <p role="alert" className="text-[13px] text-brand-red">{error}</p>}
        </div>
      </div>
    </div>
  )
}
