import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, Search, X } from 'lucide-react'
import Reveal from '../Reveal.jsx'
import ImageWithFallback from './ImageWithFallback.jsx'
import ProductDialog from './ProductDialog.jsx'
import { useOpenEnquiry } from './EnquiryDialog.jsx'
import { useCategories, useProducts } from './useCatalogueData.js'

function ProductCard({ product, onOpen, onEnquire, index }) {
  return (
    <Reveal delay={Math.min(index, 8) * 50} className="h-full">
      <article className="product-card group flex h-full flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[0_1px_2px_rgba(20,21,24,0.06)] transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1.5 hover:border-black/10 hover:shadow-[0_26px_44px_-24px_rgba(20,21,24,0.42)]">
        <button type="button" onClick={() => onOpen(product)} className="relative block h-[200px] w-full overflow-hidden bg-white text-left" aria-label={`View details for ${product.name}`}>
          <ImageWithFallback
            src={product.imageUrl}
            alt={product.name}
            label="Product image coming soon"
            imgClassName="h-full w-full object-contain p-5 transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </button>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center gap-2">
            {product.category && <span className="rounded-full bg-light-grey px-2.5 py-1 text-[12px] font-semibold text-[#3B3E45]">{product.category.name}</span>}
            {!product.specsVerified && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-semibold text-amber-800" title="Specifications are pending verification">
                Specs pending
              </span>
            )}
          </div>
          <h3 className="mt-3 text-[17px] leading-snug font-bold text-charcoal">{product.name}</h3>
          <p className="mt-2 line-clamp-2 flex-1 text-[14px] leading-relaxed text-[#4A4D54]">{product.shortDescription}</p>
          {product.sizeCapacity && <p className="mt-3 text-[13px] text-[#6B6F76]"><span className="font-semibold text-charcoal">Size / capacity:</span> {product.sizeCapacity}</p>}
          <div className="mt-5 flex items-center gap-2">
            <button type="button" onClick={() => onOpen(product)} className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-charcoal/15 px-4 text-[14px] font-semibold text-charcoal transition-colors duration-200 hover:border-charcoal hover:bg-charcoal hover:text-white">
              View details
            </button>
            <button type="button" onClick={() => onEnquire(product)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-red px-4 text-[14px] font-semibold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14]">
              Enquire now
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    </Reveal>
  )
}

export default function ProductCatalogue() {
  const [params, setParams] = useSearchParams()
  const categorySlug = params.get('category') || ''
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const products = useProducts()
  const categories = useCategories()
  const openEnquiry = useOpenEnquiry()

  // Keep the search box and category chips in sync with the URL (the dropdown and category cards link here).
  const activeCategory = useMemo(
    () => (categories.data || []).find((c) => c.slug === categorySlug) || null,
    [categories.data, categorySlug],
  )

  useEffect(() => {
    if (categorySlug && categories.data && !activeCategory) setParams({}, { replace: true })
  }, [categorySlug, categories.data, activeCategory, setParams])

  const filtered = useMemo(() => {
    const all = products.data || []
    const term = query.trim().toLowerCase()
    return all.filter((product) => {
      if (activeCategory && product.category?.slug !== activeCategory.slug) return false
      if (!term) return true
      return [product.name, product.shortDescription, product.description, product.sizeCapacity, product.category?.name]
        .filter(Boolean)
        .some((text) => text.toLowerCase().includes(term))
    })
  }, [products.data, activeCategory, query])

  const setCategory = (slug) => setParams(slug ? { category: slug } : {}, { replace: true })

  const handleEnquire = (product) => {
    setSelected(null)
    openEnquiry({ productId: product.id, productName: product.name })
  }

  return (
    <section id="catalogue" className="scroll-mt-24 bg-light-grey px-6 py-20 sm:px-10 lg:px-[66px] lg:py-24">
      <div className="mx-auto max-w-[1400px]">
        <Reveal>
          <span aria-hidden="true" className="block h-[3px] w-[55px] bg-brand-red" />
          <p className="mt-5 text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">Product catalogue</p>
          <h2 className="mt-3 text-[32px] leading-tight font-bold tracking-[-0.01em] text-charcoal sm:text-[38px]">Browse our products</h2>
          <p className="mt-3 max-w-[640px] text-[16px] text-[#4A4D54]">
            Search by name or filter by category. Specifications marked as pending are being confirmed; ask us for the latest details before ordering.
          </p>
        </Reveal>

        <div className="mt-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!activeCategory}
              onClick={() => setCategory('')}
              className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-[background-color,color,transform] duration-200 hover:-translate-y-0.5 ${
                !activeCategory ? 'bg-charcoal text-white' : 'bg-white text-charcoal hover:bg-[#E9EBEF]'
              }`}
            >
              All products
            </button>
            {(categories.data || []).map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={activeCategory?.id === category.id}
                onClick={() => setCategory(category.slug)}
                className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-[background-color,color,transform] duration-200 hover:-translate-y-0.5 ${
                  activeCategory?.id === category.id ? 'bg-brand-red text-white' : 'bg-white text-charcoal hover:bg-[#E9EBEF]'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-[340px]">
            <label htmlFor="product-search" className="sr-only">Search products</label>
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6B6F76]" aria-hidden="true" />
            <input
              id="product-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products"
              className="h-11 w-full rounded-full border border-[#D6D9DF] bg-white pr-10 pl-10 text-[15px] text-charcoal placeholder:text-[#8A8E96] focus:border-brand-red focus:outline-none focus:ring-3 focus:ring-brand-red/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#6B6F76] hover:bg-light-grey">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-6 text-[14px] text-[#5A5E66]" aria-live="polite">
          {products.loading ? 'Loading products...' : `${filtered.length} product${filtered.length === 1 ? '' : 's'} found`}
          {activeCategory ? ` in ${activeCategory.name}` : ''}
        </p>

        {products.error && (
          <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-[15px] text-red-800">
            We could not load the catalogue. Please try again later or call 8857854105.
          </div>
        )}

        {products.loading && (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[420px] animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        )}

        {!products.loading && !products.error && filtered.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-[#C9CDD4] bg-white p-10 text-center">
            <p className="text-[17px] font-semibold text-charcoal">No products match your search.</p>
            <p className="mt-2 text-[15px] text-[#4A4D54]">Try another word or choose a different category, or send us an enquiry about what you need.</p>
            <button type="button" onClick={() => openEnquiry({ defaultInterest: query })} className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-red px-6 text-[15px] font-semibold text-white hover:bg-[#CC1F14]">
              Enquire about this product
            </button>
          </div>
        )}

        {!products.loading && filtered.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} onOpen={setSelected} onEnquire={handleEnquire} />
            ))}
          </div>
        )}
      </div>

      <ProductDialog product={selected} onClose={() => setSelected(null)} onEnquire={handleEnquire} />
    </section>
  )
}
