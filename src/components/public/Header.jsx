import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, Menu, Phone, X } from 'lucide-react'
import Logo from '../Logo.jsx'
import { useActiveSection } from '../../lib/hooks.js'
import { useSiteContent } from '../../lib/siteContent.jsx'
import { useCategories } from './useCatalogueData.js'

// Each nav item maps to one or more section ids, so the indicator stays lit while scrolling through them.
const NAV = [
  { label: 'Home', to: '/#home', sections: ['home'] },
  { label: 'About Us', to: '/#about', sections: ['about'] },
  { label: 'Products', to: '/#catalogue', sections: ['products', 'catalogue'], dropdown: true },
  { label: 'Industries We Serve', to: '/#industries', sections: ['industries'] },
  { label: 'Equipment & Solutions', to: '/#equipment', sections: ['equipment'] },
  { label: 'Contact Us', to: '/#contact', sections: ['contact'] },
]
const SECTION_IDS = ['home', 'about', 'products', 'catalogue', 'industries', 'equipment', 'why', 'contact']

function NavItem({ item, active, onNavigate, categories }) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const linkClass = `nav-link relative inline-flex items-center gap-1.5 whitespace-nowrap text-[14.5px] font-medium transition-colors duration-200 hover:text-brand-red ${
    active ? 'text-brand-red is-active' : 'text-charcoal'
  }`

  if (!item.dropdown) {
    return (
      <Link to={item.to} onClick={onNavigate} className={linkClass} aria-current={active ? 'true' : undefined}>
        {item.label}
      </Link>
    )
  }

  return (
    <div
      ref={wrapper}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => e.key === 'ArrowDown' && (setOpen(true))}
        className={`${linkClass} cursor-pointer`}
      >
        {item.label}
        <ChevronDown size={15} strokeWidth={2.2} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div
        role="menu"
        className={`absolute top-full left-1/2 z-50 w-[300px] -translate-x-1/2 pt-4 transition-[opacity,transform] duration-300 ease-out ${
          open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
        }`}
      >
        <div className="rounded-xl border border-black/5 bg-white p-2 shadow-[0_24px_50px_-18px_rgba(20,21,24,0.25)]">
          <Link
            role="menuitem"
            to="/#catalogue"
            onClick={() => {
              setOpen(false)
              onNavigate?.()
            }}
            className="block rounded-lg px-3.5 py-2.5 text-[14.5px] font-semibold text-charcoal transition-colors hover:bg-light-grey hover:text-brand-red"
          >
            All products
          </Link>
          <div className="my-1 h-px bg-black/5" />
          {categories.map((category) => (
            <Link
              key={category.id}
              role="menuitem"
              to={`/?category=${category.slug}#catalogue`}
              onClick={() => {
                setOpen(false)
                onNavigate?.()
              }}
              className="block rounded-lg px-3.5 py-2 text-[14px] text-[#2B2D31] transition-colors hover:bg-light-grey hover:text-brand-red"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Header() {
  const { content } = useSiteContent()
  const { data } = useCategories()
  const categories = data || []
  const active = useActiveSection(SECTION_IDS)
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const phone = content.contact.phone

  useEffect(() => setMenuOpen(false), [location.pathname, location.hash])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isActive = (item) => item.sections.includes(active)

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md transition-shadow duration-300 ${
        scrolled ? 'shadow-[0_8px_24px_-16px_rgba(20,21,24,0.35)]' : ''
      }`}
    >
      <div className="flex h-[98px] items-center justify-between px-[64px] max-xl:h-[76px] max-xl:px-5 max-sm:px-4">
        <Logo />

        <nav aria-label="Primary" className="hidden flex-1 items-center justify-center gap-[40px] pr-4 pl-10 xl:flex">
          {NAV.map((item) => (
            <NavItem key={item.label} item={item} active={isActive(item)} categories={categories} />
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={`tel:${phone}`}
            className="phone-pill inline-flex h-[43px] items-center gap-2.5 rounded-full bg-brand-red px-[18px] text-[15.5px] font-bold whitespace-nowrap text-white shadow-[0_8px_18px_-10px_rgba(229,36,24,0.8)] transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14] max-xl:h-[38px] max-xl:px-3.5 max-xl:text-[14px] max-sm:px-3 max-sm:text-[13px]"
          >
            <Phone size={18} strokeWidth={2.2} aria-hidden="true" className="max-xl:size-4" />
            <span>{phone}</span>
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex size-10 items-center justify-center rounded-md text-charcoal transition-colors hover:bg-light-grey xl:hidden"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-menu"
        aria-label="Mobile"
        hidden={!menuOpen}
        className="border-t border-black/5 bg-white px-5 pt-2 pb-5 xl:hidden"
      >
        {NAV.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className={`block rounded-md px-3 py-3 text-[16px] font-medium hover:bg-light-grey ${isActive(item) ? 'text-brand-red' : 'text-charcoal'}`}
          >
            {item.label}
          </Link>
        ))}
        <div className="mt-2 border-t border-black/5 pt-2">
          <p className="px-3 py-2 text-[12px] font-semibold tracking-[0.12em] text-[#6B6F76] uppercase">Product categories</p>
          {categories.map((category) => (
            <Link key={category.id} to={`/?category=${category.slug}#catalogue`} className="block rounded-md px-3 py-2.5 text-[15px] text-[#2B2D31] hover:bg-light-grey">
              {category.name}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}
