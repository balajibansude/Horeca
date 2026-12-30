import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Hero from '../components/public/Hero.jsx'
import About from '../components/public/About.jsx'
import ProductCategories from '../components/public/ProductCategories.jsx'
import ProductCatalogue from '../components/public/ProductCatalogue.jsx'
import Industries from '../components/public/Industries.jsx'
import Equipment from '../components/public/Equipment.jsx'
import WhyChoose from '../components/public/WhyChoose.jsx'
import ContactSection from '../components/public/ContactSection.jsx'
import { usePageMeta } from '../lib/meta.js'

export default function HomePage() {
  const { hash, search } = useLocation()
  usePageMeta('HORECA ENTERPRISES | Housekeeping & Hygiene Solutions')

  // Scroll to #section links, including ones that also carry a ?category= filter.
  useEffect(() => {
    const id = hash.replace('#', '')
    if (!id) return
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
    return () => clearTimeout(timer)
  }, [hash, search])

  return (
    <>
      <Hero />
      <About />
      <ProductCategories />
      <ProductCatalogue />
      <Industries />
      <Equipment />
      <WhyChoose />
      <ContactSection />
    </>
  )
}
