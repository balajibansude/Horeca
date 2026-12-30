import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import Reveal from '../Reveal.jsx'
import EnquiryForm from './EnquiryForm.jsx'
import { useSiteContent } from '../../lib/siteContent.jsx'
import { useCategories } from './useCatalogueData.js'

const isPlaceholder = (value) => !value || /^\[.*\]$/.test(value.trim())

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-4">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div>
        <p className="text-[12.5px] font-semibold tracking-wide text-[#6B6F76] uppercase">{label}</p>
        <div className="mt-1 text-[16px] text-charcoal">{children}</div>
      </div>
    </div>
  )
}

export default function ContactSection() {
  const { content } = useSiteContent()
  const { contact } = content
  const { data: categories } = useCategories()
  const interestOptions = [...(categories || []).map((c) => c.name), 'Other or not sure']
  const whatsappText = encodeURIComponent('Hello HORECA Enterprises, I would like to enquire about your products.')
  const whatsappDigits = String(contact.whatsapp || '').replace(/\D/g, '')

  return (
    <section id="contact" className="scroll-mt-24 bg-light-grey px-6 py-20 sm:px-10 lg:px-[66px] lg:py-24">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
          <p className="mt-5 text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">Contact us</p>
          <h2 className="mt-3 text-[32px] leading-tight font-bold tracking-[-0.01em] text-charcoal sm:text-[38px]">Talk to our team</h2>
          <p className="mt-4 text-[16px] leading-relaxed text-[#4A4D54]">Call, message on WhatsApp, or send the form. We will respond using the details you share.</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <a href={`tel:${contact.phone}`} className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-brand-red px-6 text-[16px] font-bold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14]">
              <Phone size={18} aria-hidden="true" />
              {contact.phone}
            </a>
            {whatsappDigits && (
              <a
                href={`https://wa.me/${whatsappDigits}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full border-[1.5px] border-[#1FA855] bg-white px-6 text-[16px] font-semibold text-[#14803F] transition-[background-color,color,transform] duration-300 hover:-translate-y-0.5 hover:bg-[#1FA855] hover:text-white"
              >
                <MessageCircle size={18} aria-hidden="true" />
                WhatsApp enquiry
              </a>
            )}
          </div>

          <div className="mt-10 space-y-6 rounded-2xl bg-white p-7 shadow-[0_1px_2px_rgba(20,21,24,0.06)]">
            <Detail icon={Mail} label="Email">
              {isPlaceholder(contact.email) ? <span className="text-[#6B6F76]">{contact.email || 'Email to be added'}</span> : <a className="hover:text-brand-red" href={`mailto:${contact.email}`}>{contact.email}</a>}
            </Detail>
            <Detail icon={MapPin} label="Business address">
              <span className={isPlaceholder(contact.address) ? 'text-[#6B6F76]' : ''}>{contact.address || 'Address to be added'}</span>
            </Detail>
            {contact.hours && (
              <Detail icon={Clock} label="Business hours">
                <span className={isPlaceholder(contact.hours) ? 'text-[#6B6F76]' : ''}>{contact.hours}</span>
              </Detail>
            )}
          </div>
        </Reveal>

        <Reveal delay={120} className="lg:col-span-7">
          <div className="rounded-3xl bg-white p-7 shadow-[0_24px_50px_-30px_rgba(20,21,24,0.35)] sm:p-10">
            <h3 className="text-[22px] font-bold text-charcoal">Send an enquiry</h3>
            <p className="mt-1 mb-7 text-[15px] text-[#4A4D54]">Fields marked with * are required.</p>
            <EnquiryForm interestOptions={interestOptions} source="contact" />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
