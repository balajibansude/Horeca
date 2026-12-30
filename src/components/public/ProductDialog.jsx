import { useEffect, useRef } from 'react'
import { ArrowRight, CheckCircle2, Info, X } from 'lucide-react'
import ImageWithFallback from './ImageWithFallback.jsx'

/** Accessible product detail modal. Uses the native dialog element for focus trapping and Escape handling. */
export default function ProductDialog({ product, onClose, onEnquire }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (product && !dialog.open) dialog.showModal()
    if (!product && dialog.open) dialog.close()
  }, [product])

  useEffect(() => {
    const dialog = ref.current
    const onClick = (event) => event.target === dialog && dialog.close()
    const onCloseEvent = () => onClose()
    dialog?.addEventListener('click', onClick)
    dialog?.addEventListener('close', onCloseEvent)
    return () => {
      dialog?.removeEventListener('click', onClick)
      dialog?.removeEventListener('close', onCloseEvent)
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby="product-dialog-title"
      className="product-dialog m-auto w-[min(880px,calc(100vw-2rem))] overflow-hidden rounded-3xl border-0 bg-white p-0 text-charcoal shadow-[0_30px_80px_-20px_rgba(20,21,24,0.5)] backdrop:bg-[#141518]/60"
    >
      {product && (
        <div className="grid max-h-[90vh] grid-cols-1 overflow-y-auto md:grid-cols-2">
          <div className="relative min-h-[260px] bg-white md:min-h-full">
            <div className="absolute inset-0">
              <ImageWithFallback
                src={product.imageUrl}
                alt={product.name}
                label="Product image coming soon"
                loading="eager"
                imgClassName="h-full w-full object-contain p-8"
              />
            </div>
          </div>
          <div className="flex flex-col p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                {product.category && <p className="text-[12px] font-semibold tracking-[0.14em] text-brand-red uppercase">{product.category.name}</p>}
                <h2 id="product-dialog-title" className="mt-1 text-[26px] leading-tight font-bold">{product.name}</h2>
              </div>
              <button type="button" onClick={() => ref.current?.close()} aria-label="Close product details" className="inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-light-grey">
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-[15.5px] leading-relaxed text-[#2B2D31]">{product.description || product.shortDescription}</p>

            {!product.specsVerified && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-[13.5px] leading-snug text-amber-900">
                <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>Specifications for this item are pending verification. Ask our team for confirmed details before ordering.</span>
              </div>
            )}

            {product.features.length > 0 && (
              <div className="mt-6">
                <h3 className="text-[14px] font-bold tracking-wide text-charcoal uppercase">Key features</h3>
                <ul className="mt-3 space-y-2.5">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-[15px] text-[#2B2D31]">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand-red" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(product.sizeCapacity || product.specs.length > 0) && (
              <div className="mt-6">
                <h3 className="text-[14px] font-bold tracking-wide text-charcoal uppercase">Specifications</h3>
                <dl className="mt-3 divide-y divide-black/5 rounded-xl border border-black/5 text-[14.5px]">
                  {product.sizeCapacity && (
                    <div className="grid grid-cols-[140px_1fr] gap-3 px-4 py-2.5">
                      <dt className="text-[#6B6F76]">Size / capacity</dt>
                      <dd className="font-medium">{product.sizeCapacity}</dd>
                    </div>
                  )}
                  {product.specs.map((spec) => (
                    <div key={spec.label} className="grid grid-cols-[140px_1fr] gap-3 px-4 py-2.5">
                      <dt className="text-[#6B6F76]">{spec.label}</dt>
                      <dd className="font-medium">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <button
              type="button"
              onClick={() => onEnquire(product)}
              className="mt-8 inline-flex h-12 items-center justify-center gap-2 self-start rounded-full bg-brand-red px-8 text-[15px] font-semibold text-white transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-[#CC1F14]"
            >
              Enquire now
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
