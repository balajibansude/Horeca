import { useEffect, useRef } from 'react'
import { Loader2, X } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-brand-red text-white hover:bg-[#CC1F14] shadow-[0_6px_14px_-8px_rgba(229,36,24,0.8)]',
  dark: 'bg-charcoal text-white hover:bg-[#33353A]',
  secondary: 'border border-[#CFD3DA] bg-white text-charcoal hover:border-charcoal hover:bg-[#F7F8F9]',
  ghost: 'text-charcoal hover:bg-black/5',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
}

export function Button({ variant = 'primary', size = 'md', loading = false, className = '', children, disabled, ...props }) {
  const sizes = size === 'sm' ? 'h-9 px-3.5 text-[13.5px]' : 'h-11 px-5 text-[14.5px]'
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform,box-shadow] duration-200 hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${VARIANTS[variant]} ${sizes} ${className}`}
    >
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function Card({ className = '', children }) {
  return <section className={`rounded-2xl border border-black/5 bg-white shadow-[0_1px_2px_rgba(20,21,24,0.05)] ${className}`}>{children}</section>
}

const TONES = {
  neutral: 'bg-[#EEF0F3] text-[#3B3E45]',
  red: 'bg-brand-red/10 text-brand-red',
  amber: 'bg-amber-100 text-amber-900',
  green: 'bg-emerald-100 text-emerald-800',
  blue: 'bg-sky-100 text-sky-900',
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>
}

export function Alert({ tone = 'error', children, className = '' }) {
  const styles = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
  }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-[14px] leading-relaxed ${styles[tone]} ${className}`}>
      {children}
    </div>
  )
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-charcoal">{title}</h1>
        {description && <p className="mt-1 text-[15px] text-[#5A5E66]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#C9CDD4] bg-white px-6 py-12 text-center">
      <p className="text-[16px] font-semibold text-charcoal">{title}</p>
      {children && <div className="mt-2 text-[14.5px] text-[#5A5E66]">{children}</div>}
    </div>
  )
}

/** Native dialog wrapper: focus trap, Escape to close, backdrop click to close. */
export function Modal({ open, onClose, title, description, children, footer, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    const handleClose = () => onClose?.()
    const handleBackdrop = (event) => event.target === dialog && dialog.close()
    dialog?.addEventListener('close', handleClose)
    dialog?.addEventListener('click', handleBackdrop)
    return () => {
      dialog?.removeEventListener('close', handleClose)
      dialog?.removeEventListener('click', handleBackdrop)
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby="admin-modal-title"
      className={`admin-modal m-auto rounded-2xl border-0 bg-white p-0 text-charcoal shadow-[0_30px_80px_-20px_rgba(20,21,24,0.5)] backdrop:bg-[#141518]/55 ${wide ? 'w-[min(860px,calc(100vw-2rem))]' : 'w-[min(640px,calc(100vw-2rem))]'}`}
    >
      {open && (
        <div className="flex max-h-[90vh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-black/5 px-6 py-5">
            <div>
              <h2 id="admin-modal-title" className="text-[20px] font-bold">{title}</h2>
              {description && <p className="mt-1 text-[14px] text-[#5A5E66]">{description}</p>}
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-light-grey">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-black/5 bg-[#FAFAFB] px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-3 text-[14px] font-medium text-charcoal ${disabled ? 'opacity-60' : ''}`}>
      <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
        <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="absolute inset-0 rounded-full bg-[#C9CDD4] transition-colors duration-200 peer-checked:bg-emerald-600 peer-focus-visible:ring-3 peer-focus-visible:ring-brand-red/30" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5" />
      </span>
      {label}
    </label>
  )
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-[#5A5E66]">
      <Loader2 size={20} className="animate-spin" aria-hidden="true" />
      <span className="text-[14.5px]">{label}...</span>
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search' }) {
  return (
    <div className="w-full sm:w-72">
      <label className="sr-only" htmlFor="admin-search">{placeholder}</label>
      <input
        id="admin-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-full border border-[#D6D9DF] bg-white px-4 text-[14.5px] placeholder:text-[#8A8E96] focus:border-brand-red focus:outline-none focus:ring-3 focus:ring-brand-red/15"
      />
    </div>
  )
}

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
