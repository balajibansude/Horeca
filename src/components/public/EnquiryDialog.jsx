import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import EnquiryForm from './EnquiryForm.jsx'

const EnquiryContext = createContext(() => {})

/** Provides openEnquiry({ productId, productName }) to any component. */
export function EnquiryProvider({ children }) {
  const dialogRef = useRef(null)
  const [prefill, setPrefill] = useState({ productId: null, productName: '', defaultInterest: '' })
  const [formKey, setFormKey] = useState(0)

  const openEnquiry = useCallback((next = {}) => {
    setPrefill({
      productId: next.productId ?? null,
      productName: next.productName ?? '',
      defaultInterest: next.defaultInterest ?? '',
    })
    setFormKey((key) => key + 1)
    dialogRef.current?.showModal()
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    const handleClick = (event) => {
      // Click on the backdrop (the dialog element itself) closes it.
      if (event.target === dialog) dialog.close()
    }
    dialog?.addEventListener('click', handleClick)
    return () => dialog?.removeEventListener('click', handleClick)
  }, [])

  return (
    <EnquiryContext.Provider value={openEnquiry}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="enquiry-dialog-title"
        className="enquiry-dialog m-auto w-[min(640px,calc(100vw-2rem))] rounded-2xl border-0 bg-white p-0 text-charcoal shadow-[0_30px_80px_-20px_rgba(20,21,24,0.45)] backdrop:bg-[#141518]/60"
      >
        <div className="max-h-[88vh] overflow-y-auto p-6 sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-semibold tracking-[0.14em] text-brand-red uppercase">Enquire now</p>
              <h2 id="enquiry-dialog-title" className="mt-1 text-[24px] leading-tight font-bold">
                {prefill.productName ? prefill.productName : 'Send us an enquiry'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close enquiry form"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-charcoal transition-colors duration-200 hover:bg-light-grey"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <EnquiryForm
            key={formKey}
            productId={prefill.productId}
            productName={prefill.productName}
            defaultInterest={prefill.defaultInterest}
            source={prefill.productName ? 'product' : 'contact'}
          />
        </div>
      </dialog>
    </EnquiryContext.Provider>
  )
}

export const useOpenEnquiry = () => useContext(EnquiryContext)
