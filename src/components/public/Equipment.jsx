import { ArrowRight } from 'lucide-react'
import Reveal from '../Reveal.jsx'
import ImageWithFallback from './ImageWithFallback.jsx'
import { useOpenEnquiry } from './EnquiryDialog.jsx'
import { useSiteContent } from '../../lib/siteContent.jsx'

export default function Equipment() {
  const { content } = useSiteContent()
  const items = content.equipment?.items || []
  const openEnquiry = useOpenEnquiry()

  return (
    <section id="equipment" className="scroll-mt-24 bg-white px-6 py-20 sm:px-10 lg:px-[66px] lg:py-24">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-[640px]">
            <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
            <p className="mt-5 text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">Equipment and solutions</p>
            <h2 className="mt-3 text-[32px] leading-tight font-bold tracking-[-0.01em] text-charcoal sm:text-[38px]">Equipment built for commercial cleaning</h2>
          </Reveal>
          <Reveal delay={100} className="max-w-[420px] text-[15.5px] leading-relaxed text-[#4A4D54]">
            Tell us about your floor area, traffic and washroom count. We will help you choose the equipment that fits.
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <Reveal key={item.title} delay={(index % 3) * 80} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-black/5 bg-white transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_26px_44px_-24px_rgba(20,21,24,0.4)]">
                <div className="relative h-[210px] overflow-hidden bg-white">
                  <ImageWithFallback
                    src={item.imageUrl}
                    alt={item.title}
                    label={`${item.title}: image coming soon`}
                    imgClassName="h-full w-full object-contain p-6 transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-[18px] font-bold text-charcoal">{item.title}</h3>
                  <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-[#4A4D54]">{item.description}</p>
                  <button
                    type="button"
                    onClick={() => openEnquiry({ defaultInterest: item.interest || item.title })}
                    className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-charcoal px-5 text-[14.5px] font-semibold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-brand-red"
                  >
                    Enquire now
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
