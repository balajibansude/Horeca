import Reveal from '../Reveal.jsx'
import { benefitIcons } from '../../lib/icons.js'
import { useSiteContent } from '../../lib/siteContent.jsx'

export default function WhyChoose() {
  const { content } = useSiteContent()
  const items = content.why_choose?.items || []

  return (
    <section id="why" className="scroll-mt-24 bg-charcoal px-6 py-20 text-white sm:px-10 lg:px-[66px] lg:py-24">
      <div className="mx-auto max-w-[1400px]">
        <Reveal className="max-w-[640px]">
          <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
          <p className="mt-5 text-[13px] font-semibold tracking-[0.16em] text-[#FF7A70] uppercase">Why choose HORECA</p>
          <h2 className="mt-3 text-[32px] leading-tight font-bold tracking-[-0.01em] sm:text-[38px]">Practical support for everyday cleaning</h2>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => {
            const Icon = benefitIcons[item.icon] || benefitIcons.shield
            return (
              <Reveal key={item.title} delay={(index % 3) * 80} className="h-full">
                <div className="group h-full bg-charcoal p-8 transition-colors duration-300 hover:bg-[#2A2C30]">
                  <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-brand-red text-white shadow-[0_10px_22px_-10px_rgba(229,36,24,0.9)] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:rotate-[-4deg]">
                    <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="mt-6 text-[19px] font-bold">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#C9CBD1]">{item.description}</p>
                </div>
              </Reveal>
            )
          })}
        </div>

        <Reveal delay={120} className="mt-10">
          <div className="relative flex flex-col items-start justify-between gap-4 overflow-hidden rounded-2xl bg-brand-red px-8 py-6 sm:flex-row sm:items-center">
            <p className="text-[26px] leading-tight font-bold">
              New Look. <span className="relative inline-block">Same Trust.</span>
            </p>
            <p className="text-[15px] text-white/90">Same dependable products and service, with a clearer way to enquire online.</p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
