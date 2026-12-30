import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/meta.js'

export default function PrivacyPage() {
  usePageMeta('Privacy Policy | HORECA ENTERPRISES')
  return (
    <main className="mx-auto max-w-[820px] px-6 py-20 text-[16px] leading-relaxed text-[#2B2D31] sm:px-10">
      <p className="text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">Legal</p>
      <h1 className="mt-3 text-[34px] font-bold text-charcoal">Privacy Policy</h1>
      <p className="mt-6">
        This page describes the personal information HORECA ENTERPRISES collects through this website and how it is used.
      </p>
      <h2 className="mt-8 text-[20px] font-bold text-charcoal">Information we collect</h2>
      <p className="mt-3">
        When you send an enquiry, we store the details you enter: your name, company (optional), phone number, email address (optional),
        the product or service you are interested in, and your message. We do not collect payment details on this website.
      </p>
      <h2 className="mt-8 text-[20px] font-bold text-charcoal">How we use it</h2>
      <p className="mt-3">We use these details only to respond to your enquiry and to provide the products or information you asked for.</p>
      <h2 className="mt-8 text-[20px] font-bold text-charcoal">Your choices</h2>
      <p className="mt-3">
        You can ask us to correct or delete the details you have sent by calling 8857854105 or using the contact details on the home page.
      </p>
      <p className="mt-10 rounded-xl bg-light-grey p-5 text-[15px] text-[#4A4D54]">
        [Placeholder: the full privacy policy text, data retention period and grievance officer details must be supplied by HORECA ENTERPRISES
        and reviewed before publication.]
      </p>
      <Link to="/" className="mt-10 inline-block font-semibold text-brand-red underline underline-offset-4">
        Back to home
      </Link>
    </main>
  )
}
