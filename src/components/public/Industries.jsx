import { CheckCircle2 } from 'lucide-react'
import Reveal from '../Reveal.jsx'
import { industryIcons } from '../../lib/icons.js'
import { useIndustries } from './useCatalogueData.js'
import ImageWithFallback from './ImageWithFallback.jsx'
import { useOpenEnquiry } from './EnquiryDialog.jsx'

export default function Industries() {
  const { data: industries, loading, error } = useIndustries()
  const openEnquiry = useOpenEnquiry()

  return (
    <section id="industries" className="scroll-mt-24 bg-light-grey px-6 py-20 sm:px-10 lg:px-[66px] lg:py-24">
      <div className="mx-auto max-w-[1400px]">
        <Reveal className="max-w-[680px]">
          <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
          <p className="mt-5 text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">Industries we serve</p>
          <h2 className="mt-3 text-[32px] leading-tight font-bold tracking-[-0.01em] text-charcoal sm:text-[38px]">Housekeeping solutions for every kind of space</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-[#4A4D54]">Serving diverse sectors with reliable housekeeping and hygiene solutions. Each sector has its own cleaning routine, and we suggest products that fit it.</p>
        </Reveal>

        {loading && (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[300px] animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        )}
        {error && <p role="alert" className="mt-10 text-[15px] text-brand-red">Industries could not be loaded right now. Please call 8857854105.</p>}

        {industries && (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {industries.map((industry, index) => {
              const Icon = industryIcons[industry.icon] || industryIcons.building
              return (
                <Reveal key={industry.id} delay={(index % 4) * 70} className="h-full">
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(20,21,24,0.06)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_26px_44px_-24px_rgba(20,21,24,0.42)]">
                    <div className="relative flex h-[150px] items-center justify-center overflow-hidden bg-charcoal">
                      {industry.imageUrl ? (
                        <ImageWithFallback src={industry.imageUrl} alt={industry.name} label={`${industry.name}: image`} fit={false} imgClassName="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                      ) : (
                        <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-white/10 text-white transition-transform duration-500 group-hover:scale-110">
                          <Icon size={32} strokeWidth={1.6} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="text-[18px] font-bold text-charcoal">{industry.name}</h3>
                      <p className="mt-2 text-[14.5px] leading-relaxed text-[#4A4D54]">{industry.description}</p>
                      {industry.solutions.length > 0 && (
                        <ul className="mt-4 space-y-2 border-t border-black/5 pt-4">
                          {industry.solutions.map((solution) => (
                            <li key={solution} className="flex items-start gap-2 text-[14px] text-[#2B2D31]">
                              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand-red" aria-hidden="true" />
                              {solution}
                            </li>
                          ))}
                        </ul>
                      )}
                      <button
                        type="button"
                        onClick={() => openEnquiry({ defaultInterest: industry.name })}
                        className="mt-auto inline-flex h-10 items-center self-start pt-5 text-[14.5px] font-semibold text-brand-red transition-[gap] duration-300 hover:underline"
                      >
                        Ask about {industry.name.split(' ')[0].toLowerCase()} solutions
                      </button>
                    </div>
                  </article>
                </Reveal>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
