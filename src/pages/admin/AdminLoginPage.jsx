import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import FormField, { inputClass } from '../../components/FormField.jsx'
import { adminApi, ApiError } from '../../lib/api.js'
import { usePageMeta } from '../../lib/meta.js'

function validate({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Enter the administrator email.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

export default function AdminLoginPage() {
  usePageMeta('Admin sign in | HORECA ENTERPRISES', 'Administrator sign in.')
  const navigate = useNavigate()
  const location = useLocation()
  const destination = location.state?.from && location.state.from.startsWith('/admin/') ? location.state.from : '/admin/dashboard'
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    adminApi.me().then(() => navigate('/admin/dashboard', { replace: true })).catch(() => {})
  }, [navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setServerError('')
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSubmitting(true)
    try {
      await adminApi.login({ email: values.email.trim(), password: values.password })
      navigate(destination, { replace: true })
    } catch (error) {
      setValues((current) => ({ ...current, password: '' }))
      setServerError(error instanceof ApiError ? error.message : 'Sign in failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const field = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-light-grey lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-charcoal p-12 text-white lg:flex">
        <div className="absolute -top-32 -right-32 size-[420px] rounded-full bg-brand-red/20 blur-3xl" aria-hidden="true" />
        <Logo className="relative [&_span:first-child]:text-white [&_span:last-child]:text-[#FF7A70]" />
        <div className="relative max-w-[460px]">
          <p className="text-[13px] font-semibold tracking-[0.16em] text-[#FF7A70] uppercase">Administrator access</p>
          <h1 className="mt-4 text-[38px] leading-tight font-bold">Manage products, enquiries and website content.</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-[#C9CBD1]">
            This dashboard is for the single HORECA administrator. Access is checked by the server on every request.
          </p>
        </div>
        <p className="relative text-[13px] text-[#9A9EA6]">Need help? Contact the website owner.</p>
      </div>

      <div className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden">
            <Logo />
          </div>
          <h2 className="mt-8 text-[28px] font-bold text-charcoal lg:mt-0">Sign in</h2>
          <p className="mt-2 text-[15px] text-[#5A5E66]">Enter the administrator email and password.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5 rounded-2xl bg-white p-7 shadow-[0_24px_50px_-30px_rgba(20,21,24,0.35)]">
            <FormField label="Email" required error={errors.email}>
              {({ id, invalid, describedBy }) => (
                <input id={id} type="email" autoComplete="username" value={values.email} onChange={field('email')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
              )}
            </FormField>

            <FormField label="Password" required error={errors.password}>
              {({ id, invalid, describedBy }) => (
                <div className="relative">
                  <input id={id} type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={values.password} onChange={field('password')} aria-invalid={invalid} aria-describedby={describedBy} className={`${inputClass} pr-12 ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-[#5A5E66] hover:bg-light-grey">
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              )}
            </FormField>

            {serverError && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-[14px] text-red-800">
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                {serverError}
              </div>
            )}

            <button type="submit" disabled={submitting} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-red text-[15px] font-semibold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14] disabled:cursor-wait disabled:opacity-80">
              {submitting && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-[14px] text-[#5A5E66]">
            <Link to="/" className="font-semibold text-brand-red underline underline-offset-4">Back to the website</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
