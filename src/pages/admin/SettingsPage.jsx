import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { adminApi, ApiError } from '../../lib/api.js'
import FormField, { inputClass } from '../../components/FormField.jsx'
import { Alert, Button, Card, PageHeader } from '../../components/admin/ui.jsx'

function PasswordInput({ id, value, onChange, shown, setShown, invalid, describedBy }) {
  return (
    <div className="relative">
      <input id={id} type={shown ? 'text' : 'password'} value={value} onChange={onChange} aria-invalid={invalid} aria-describedby={describedBy} autoComplete="new-password" className={`${inputClass} pr-12 ${invalid ? 'border-brand-red' : 'border-[#D6D9DF]'}`} />
      <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-[#5A5E66] hover:bg-light-grey">
        {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const { email } = useOutletContext() || {}
  const navigate = useNavigate()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [shown, setShown] = useState({ currentPassword: false, newPassword: false, confirm: false })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [done, setDone] = useState(false)

  const set = (key) => (e) => {
    setForm((c) => ({ ...c, [key]: e.target.value }))
    if (errors[key]) setErrors((c) => ({ ...c, [key]: undefined }))
  }

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    const local = {}
    if (!form.currentPassword) local.currentPassword = 'Enter your current password.'
    if (form.newPassword.length < 12) local.newPassword = 'Use at least 12 characters.'
    if (form.newPassword === form.currentPassword && form.newPassword) local.newPassword = 'Choose a password different from the current one.'
    if (form.confirm !== form.newPassword) local.confirm = 'The passwords do not match.'
    if (Object.keys(local).length) return setErrors(local)

    setSaving(true)
    try {
      await adminApi.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
      setDone(true)
      setTimeout(() => navigate('/admin/login', { replace: true }), 2000)
    } catch (error) {
      setErrors(error instanceof ApiError ? error.fields || {} : {})
      setFormError(error instanceof ApiError ? error.message : 'The password could not be changed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Your administrator account." />

      <Card className="max-w-[720px] p-6 sm:p-8">
        <h2 className="text-[18px] font-bold">Account</h2>
        <p className="mt-2 text-[15px] text-[#3B3E45]">Signed in as <span className="font-semibold">{email}</span>.</p>
        <p className="mt-1 text-[14px] text-[#5A5E66]">There is one administrator account. It cannot be created from the website.</p>
      </Card>

      <Card className="max-w-[720px] p-6 sm:p-8">
        <h2 className="text-[18px] font-bold">Change password</h2>
        <p className="mt-1 mb-6 text-[14px] text-[#5A5E66]">Changing the password signs out every session, including this one.</p>

        {done ? (
          <Alert tone="success">Password changed. You will be taken to the sign-in page.</Alert>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <FormField label="Current password" required error={errors.currentPassword}>
              {({ id, invalid, describedBy }) => <PasswordInput id={id} value={form.currentPassword} onChange={set('currentPassword')} shown={shown.currentPassword} setShown={(v) => setShown((s) => ({ ...s, currentPassword: v }))} invalid={invalid} describedBy={describedBy} />}
            </FormField>
            <FormField label="New password" required error={errors.newPassword} hint={errors.newPassword ? undefined : 'At least 12 characters.'}>
              {({ id, invalid, describedBy }) => <PasswordInput id={id} value={form.newPassword} onChange={set('newPassword')} shown={shown.newPassword} setShown={(v) => setShown((s) => ({ ...s, newPassword: v }))} invalid={invalid} describedBy={describedBy} />}
            </FormField>
            <FormField label="Confirm new password" required error={errors.confirm}>
              {({ id, invalid, describedBy }) => <PasswordInput id={id} value={form.confirm} onChange={set('confirm')} shown={shown.confirm} setShown={(v) => setShown((s) => ({ ...s, confirm: v }))} invalid={invalid} describedBy={describedBy} />}
            </FormField>
            {formError && <Alert>{formError}</Alert>}
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>Update password</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  )
}
