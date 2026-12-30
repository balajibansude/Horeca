import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useSiteContent } from '../lib/siteContent.jsx'
import { useCategories, useIndustries } from './public/useCatalogueData.js'

const QUICK = [
  { label: 'Home', to: '/#home' },
  { label: 'About Us', to: '/#about' },
  { label: 'Products', to: '/#catalogue' },
  { label: 'Industries We Serve', to: '/#industries' },
  { label: 'Equipment & Solutions', to: '/#equipment' },
  { label: 'Contact Us', to: '/#contact' },
]

export default function Footer() {
  const { content } = useSiteContent()
  const { data: categories } = useCategories()
  const { data: industries } = useIndustries()
  const { contact, footer, social } = content
  const year = new Date().getFullYear()
  const links = social?.links || []

  return (
    <footer className="bg-[#17181B] text-[#C9CBD1]">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-12 px-6 py-16 sm:px-10 md:grid-cols-2 lg:grid-cols-4 lg:px-[66px]">
        <div>
          <Logo />
          <p className="mt-6 text-[15px] leading-relaxed">{footer.intro}</p>
          {links.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-3">
              {links.map((link) => (
                <li key={link.url}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-4 py-1.5 text-[13.5px] text-white transition-colors hover:border-brand-red hover:bg-brand-red">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="text-[13px] font-bold tracking-[0.14em] text-white uppercase">Quick links</h3>
          <ul className="mt-5 space-y-3 text-[15px]">
            {QUICK.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className="footer-link transition-colors duration-200 hover:text-white">{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-[13px] font-bold tracking-[0.14em] text-white uppercase">Product categories</h3>
          <ul className="mt-5 space-y-3 text-[15px]">
            {(categories || []).map((category) => (
              <li key={category.id}>
                <Link to={`/?category=${category.slug}#catalogue`} className="footer-link transition-colors duration-200 hover:text-white">{category.name}</Link>
              </li>
            ))}
          </ul>
          <h3 className="mt-8 text-[13px] font-bold tracking-[0.14em] text-white uppercase">Industries</h3>
          <ul className="mt-4 space-y-2 text-[14.5px]">
            {(industries || []).slice(0, 8).map((industry) => (
              <li key={industry.id}>
                <Link to="/#industries" className="footer-link transition-colors duration-200 hover:text-white">{industry.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-[13px] font-bold tracking-[0.14em] text-white uppercase">Contact</h3>
          <ul className="mt-5 space-y-3 text-[15px]">
            <li>
              <a href={`tel:${contact.phone}`} className="footer-link transition-colors duration-200 hover:text-white">Phone: {contact.phone}</a>
            </li>
            {contact.email && !/^\[.*\]$/.test(contact.email) && (
              <li>
                <a href={`mailto:${contact.email}`} className="footer-link transition-colors duration-200 hover:text-white">{contact.email}</a>
              </li>
            )}
            {contact.address && <li className="leading-relaxed">{contact.address}</li>}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-6 py-6 text-[13.5px] sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-[66px]">
          <p>&copy; {year} {footer.copyrightHolder}. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/privacy-policy" className="footer-link transition-colors duration-200 hover:text-white">Privacy Policy</Link>
            <Link to="/admin/login" className="footer-link text-[#8A8E98] transition-colors duration-200 hover:text-white">Super Admin Login</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
