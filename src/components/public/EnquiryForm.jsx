import { useState } from 'react'
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { publicApi, ApiError } from '../../lib/api.js'
import FormField, { inputClass } from '../FormField.jsx'

const PHONE_OK = /^\+?\d{10,13}$/
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEnquiry(values) {
  const errors = {}
  if (values.fullName.trim().length < 2) errors.fullName = 'Enter your full name.'
  const phone = values.phone.replace(/[\s()-]/g, '')
  if (!phone) errors.phone = 'Enter a phone number so we can reach you.'
  else if (!PHONE_OK.test(phone)) errors.phone = 'Enter 10 to 13 digits, with an optional + country code.'
  if (values.email.trim() && !EMAIL_OK.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  if (values.message.trim().length < 10) errors.message = 'Tell us a little more (at least 10 characters).'
  return errors
}

/**
 * Enquiry form used in the product dialog and the contact section.
 * productId and productName are sent when the enquiry is about a specific product.
 */
export default function EnquiryForm({
  productId = null,
  productName = '',
  defaultInterest = '',
  interestOptions = null,
  source = 'contact',
  submitLabel = 'Send enquiry',
  onSuccess,
}) {
  const [values, setValues] = useState({
    fullName: '',
    company: '',
    phone: '',
    email: '',
    interest: defaultInterest,
    message: productName ? `I would like more information about ${productName}.` : '',
    website: '',
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | submitting | success | error
  const [serverError, setServerError] = useState('')

  const set = (key) => (event) => {
    const value = event.target.value
    setValues((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setServerError('')
    const nextErrors = validateEnquiry(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setStatus('submitting')
    try {
      const result = await publicApi.submitEnquiry({
        fullName: values.fullName.trim(),
        company: values.company.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        interest: productName || values.interest.trim(),
        productId,
        message: values.message.trim(),
        website: values.website,
        source,
      })
      setStatus('success')
      onSuccess?.(result)
    } catch (error) {
      setStatus('error')
      const apiErrors = error instanceof ApiError ? error.fields : {}
      setErrors((current) => ({ ...current, ...apiErrors }))
      setServerError(error instanceof ApiError ? error.message : 'Something went wrong. Please try again.')
    }
  }

  if (status === 'success') {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
        <CheckCircle2 className="text-emerald-600" size={30} aria-hidden="true" />
        <h3 className="text-[18px] font-semibold text-charcoal">Thank you. Your enquiry has been received.</h3>
        <p className="text-[15px] leading-relaxed text-[#4A4D54]">
          Our team will contact you on the number you provided. For urgent requests, call 8857854105.
        </p>
      </div>
    )
  }

  const submitting = status === 'submitting'

  return (
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
      {/* Honeypot: hidden from people, often filled by bots */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
        </label>
      </div>

      <FormField label="Full name" required error={errors.fullName}>
        {({ id, invalid, describedBy }) => (
          <input id={id} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} autoComplete="name" value={values.fullName} onChange={set('fullName')} aria-invalid={invalid} aria-describedby={describedBy} />
        )}
      </FormField>

      <FormField label="Company name" error={errors.company}>
        {({ id, invalid, describedBy }) => (
          <input id={id} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} autoComplete="organization" value={values.company} onChange={set('company')} aria-invalid={invalid} aria-describedby={describedBy} />
        )}
      </FormField>

      <FormField label="Phone number" required error={errors.phone} hint={errors.phone ? undefined : 'Include your country code if outside India.'}>
        {({ id, invalid, describedBy }) => (
          <input id={id} type="tel" inputMode="tel" className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} autoComplete="tel" value={values.phone} onChange={set('phone')} aria-invalid={invalid} aria-describedby={describedBy} />
        )}
      </FormField>

      <FormField label="Email (optional)" error={errors.email}>
        {({ id, invalid, describedBy }) => (
          <input id={id} type="email" className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} autoComplete="email" value={values.email} onChange={set('email')} aria-invalid={invalid} aria-describedby={describedBy} />
        )}
      </FormField>

      <FormField label="Product or service interested in" error={errors.interest} className="sm:col-span-2">
        {({ id, invalid, describedBy }) =>
          productName ? (
            <div id={id} className="rounded-lg border border-[#D6D9DF] bg-light-grey px-3.5 py-2.5 text-[15px] font-medium text-charcoal" aria-describedby={describedBy}>
              {productName}
            </div>
          ) : interestOptions ? (
            <select id={id} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} value={values.interest} onChange={set('interest')} aria-invalid={invalid} aria-describedby={describedBy}>
              <option value="">Select an option</option>
              {interestOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input id={id} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} value={values.interest} onChange={set('interest')} aria-invalid={invalid} aria-describedby={describedBy} />
          )
        }
      </FormField>

      <FormField label="Message" required error={errors.message} className="sm:col-span-2">
        {({ id, invalid, describedBy }) => (
          <textarea id={id} rows={4} className={`${inputClass} resize-y ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} value={values.message} onChange={set('message')} aria-invalid={invalid} aria-describedby={describedBy} placeholder="Quantities, site type, delivery location or any questions." />
        )}
      </FormField>

      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-[#6B6F76]">Your details are used only to respond to this enquiry.</p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-red px-8 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(229,36,24,0.6)] transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14] hover:shadow-[0_12px_24px_-8px_rgba(229,36,24,0.7)] active:translate-y-0 disabled:cursor-wait disabled:opacity-80"
        >
          {submitting && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
          {submitting ? 'Sending...' : submitLabel}
        </button>
      </div>

      {status === 'error' && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-800 sm:col-span-2">
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{serverError} Your enquiry was not sent. You can also call 8857854105.</span>
        </div>
      )}
    </form>
  )
}
