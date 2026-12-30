import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSiteContent } from '../../lib/siteContent.jsx'

export default function Hero() {
  const { content } = useSiteContent()
  const { hero } = content

  return (
    <section
      id="home"
      className="relative isolate overflow-hidden bg-gradient-to-br from-[#F4F5F7] via-[#F7F8F9] to-white xl:h-[392px]"
    >
      {/* Staff + trolley photo with the curved left edge from the reference design */}
      <div className="hero-photo relative h-[260px] w-full sm:h-[340px] lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[44%] xl:w-[52.6%] lg:[clip-path:polygon(16.3%_0,12.4%_13%,8.3%_26%,4.5%_38%,1.5%_51%,0.4%_76%,0_100%,100%_100%,100%_0)]">
        <img
          src="/images/hero-cleaning-staff.jpg"
          alt="HORECA Enterprises staff member pushing a housekeeping trolley with cleaning supplies"
          className="h-full w-full object-cover object-[center_60%]"
          fetchPriority="high"
        />
      </div>

      <div className="relative z-10 flex flex-col justify-center px-6 pt-12 pb-10 sm:px-10 lg:w-[56%] lg:px-[56px] lg:py-14 xl:h-full xl:w-[58%] xl:px-[68px] xl:py-0">
        <span aria-hidden="true" className="hero-rise block h-[2px] w-[72px] bg-brand-red" style={{ animationDelay: '0ms' }} />

        <h1 className="hero-rise mt-6 text-[36px] leading-[1.08] font-bold tracking-[-0.02em] text-charcoal sm:text-[44px] lg:mt-[16px] lg:text-[38px] lg:leading-[1.08] xl:text-[55px] xl:leading-[1.01]" style={{ animationDelay: '80ms' }}>
          <span className="block font-semibold xl:text-[51.5px]">{hero.line1}</span>
          <span className="block text-brand-red">{hero.line2}</span>
          <span className="block text-brand-red">{hero.line3}</span>
        </h1>

        <p className="hero-rise mt-5 max-w-[520px] text-[16px] leading-[1.6] text-[#2B2D31] sm:text-[18px] lg:mt-[16px] lg:text-[18px] lg:leading-[27px]" style={{ animationDelay: '160ms' }}>
          {hero.description}
        </p>

        <div className="hero-rise mt-7 flex flex-wrap items-center gap-3 lg:mt-[22px]" style={{ animationDelay: '240ms' }}>
          <Link
            to="/#catalogue"
            className="group inline-flex h-[46px] items-center gap-2.5 rounded-full bg-brand-red px-[26px] text-[16px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(229,36,24,0.85)] transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14] hover:shadow-[0_14px_26px_-10px_rgba(229,36,24,0.9)]"
          >
            Explore Our Products
            <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          <Link
            to="/#contact"
            className="inline-flex h-[46px] items-center gap-2 rounded-full border-[1.5px] border-charcoal/80 bg-white/60 px-[24px] text-[16px] font-semibold text-charcoal backdrop-blur-sm transition-[background-color,color,border-color] duration-300 hover:border-brand-red hover:bg-brand-red hover:text-white"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  )
}
