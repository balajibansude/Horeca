import { CheckCircle2, Compass, Eye, Target } from 'lucide-react'
import Reveal from '../Reveal.jsx'
import { useSiteContent } from '../../lib/siteContent.jsx'

const STEPS = [
  { title: 'Understand the site', text: 'We learn about your premises, cleaning routine and daily traffic.' },
  { title: 'Recommend the right fit', text: 'We suggest products and equipment suited to that routine and budget.' },
  { title: 'Support after enquiry', text: 'Our team stays available to answer questions about your order.' },
]

function Card({ icon: Icon, title, children, delay = 0 }) {
  return (
    <Reveal delay={delay} className="rounded-2xl border border-black/5 bg-white p-7 shadow-[0_1px_0_rgba(0,0,0,0.03)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(20,21,24,0.3)]">
      <span className="mb-5 inline-flex size-12 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
        <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="text-[20px] font-bold text-charcoal">{title}</h3>
      <div className="mt-3 text-[15.5px] leading-relaxed text-[#4A4D54]">{children}</div>
    </Reveal>
  )
}

export default function About() {
  const { content } = useSiteContent()
  const { about, mission_vision: mv = {}, why_choose: why = {} } = content
  const reasons = (why.items || []).map((item) => item.title)

  return (
    <section id="about" className="bg-white px-6 py-20 sm:px-10 lg:px-[66px] lg:py-24">
      <div className="mx-auto max-w-[1400px]">
        <Reveal className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
            <p className="mt-5 text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">About HORECA</p>
            <h2 className="mt-3 text-[32px] leading-[1.15] font-bold tracking-[-0.01em] text-charcoal sm:text-[38px]">Clean spaces start with the right partner.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-[#2B2D31]">{about.intro}</p>
          </div>
          <div className="lg:col-span-7">
            <div className="about-image relative overflow-hidden rounded-3xl">
              <img
                src="/images/hero-cleaning-staff.jpg"
                alt="HORECA Enterprises housekeeping team member with a cleaning trolley"
                loading="lazy"
                className="h-[320px] w-full object-cover object-[center_40%] transition-transform duration-[1200ms] ease-out sm:h-[380px]"
              />
            </div>
          </div>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card icon={Compass} title="Who We Are">
            <p>{about.whoWeAre}</p>
          </Card>
          <Card icon={Target} title="What We Do" delay={80}>
            <p>{about.whatWeDo}</p>
          </Card>
          <Card icon={Target} title="Our Mission" delay={120}>
            <p>{mv.mission}</p>
          </Card>
          <Card icon={Eye} title="Our Vision" delay={160}>
            <p>{mv.vision}</p>
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Reveal className="rounded-2xl bg-light-grey p-8 lg:col-span-7">
            <h3 className="text-[20px] font-bold text-charcoal">Our Business Approach</h3>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#4A4D54]">{about.businessApproach}</p>
            <ol className="mt-6 grid gap-4 sm:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-xl bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
                  <span className="text-[13px] font-bold text-brand-red">0{index + 1}</span>
                  <p className="mt-1 text-[15px] font-semibold text-charcoal">{step.title}</p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[#5A5E66]">{step.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={100} className="rounded-2xl border border-black/5 bg-white p-8 lg:col-span-5">
            <h3 className="text-[20px] font-bold text-charcoal">Why businesses choose HORECA</h3>
            <ul className="mt-5 space-y-3">
              {reasons.map((reason) => (
                <li key={reason} className="flex items-start gap-3 text-[15.5px] text-[#2B2D31]">
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-brand-red" aria-hidden="true" />
                  {reason}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
