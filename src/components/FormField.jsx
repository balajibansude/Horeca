import { useId } from 'react'

export const inputClass =
  'w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-charcoal shadow-[inset_0_1px_2px_rgba(32,33,36,0.04)] placeholder:text-[#9A9EA6] transition-[border-color,box-shadow] duration-200 focus:border-brand-red focus:outline-none focus:ring-3 focus:ring-brand-red/15 disabled:bg-light-grey disabled:text-[#8A8E96]'

/** Label, control and message wired together for screen readers. */
export default function FormField({ label, error, hint, required = false, children, className = '' }) {
  const id = useId()
  const messageId = `${id}-message`
  const control = typeof children === 'function' ? children({ id, invalid: Boolean(error), describedBy: messageId }) : children
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[13.5px] font-semibold text-charcoal">
        {label}
        {required && <span className="ml-0.5 text-brand-red" aria-hidden="true">*</span>}
      </label>
      {control}
      {error ? (
        <p id={messageId} className="text-[13px] text-brand-red" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-[12.5px] text-[#6B6F76]">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
