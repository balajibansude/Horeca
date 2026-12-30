import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Reveal from '../Reveal.jsx'
import ImageWithFallback from './ImageWithFallback.jsx'
import { useCategories } from './useCatalogueData.js'

function CategoryCard({ category, index }) {
  return (
    <Reveal delay={index * 60} className="h-full">
      <article className="category-card group flex h-full flex-col overflow-hidden rounded-2xl border border-black/5 bg-card-grey shadow-[0_1px_2px_rgba(20,21,24,0.06)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_24px_40px_-22px_rgba(20,21,24,0.42)]">
        <div className="relative h-[170px] overflow-hidden bg-white">
          <ImageWithFallback
            src={category.imageUrl}
            alt={category.name}
            label={`${category.name}: image coming soon`}
            imgClassName="h-full w-full object-contain p-5 transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-[17px] font-bold text-charcoal">{category.name}</h3>
          <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[#4A4D54]">{category.description}</p>
          <Link
            to={`/?category=${category.slug}#catalogue`}
            className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-brand-red transition-[gap] duration-300 hover:gap-2.5"
          >
            Explore Products
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </article>
    </Reveal>
  )
}

export default function ProductCategories() {
  const { data: categories, loading, error } = useCategories()

  return (
    <section id="products" className="bg-white px-6 pt-[30px] pb-16 sm:px-10 lg:px-[66px] lg:pb-20">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
            <h2 className="mt-3 text-[32px] leading-tight font-bold tracking-[-0.01em] text-charcoal sm:text-[36px]">Our Product Categories</h2>
            <p className="mt-2 max-w-[560px] text-[16px] text-[#4A4D54]">Everything a housekeeping team needs, grouped by how it is used on site.</p>
          </div>
          <Link to="/#catalogue" className="pb-1 text-[15px] font-semibold text-brand-red underline underline-offset-[4px] transition-opacity hover:opacity-80">
            View all products
          </Link>
        </div>

        {loading && (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading categories">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[330px] animate-pulse rounded-2xl bg-card-grey" />
            ))}
          </div>
        )}
        {error && <p role="alert" className="mt-10 text-[15px] text-brand-red">We could not load categories right now. Please call 8857854105.</p>}
        {categories && (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category, index) => (
              <CategoryCard key={category.id} category={category} index={index} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
