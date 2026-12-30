import { createContext, useContext, useMemo } from 'react'
import { publicApi } from './api.js'
import { useAsync } from './hooks.js'

// Shown only if the API is unreachable, so the hero and contact details never disappear.
const fallback = {
  hero: {
    line1: 'Your Trusted Partner for',
    line2: 'Housekeeping & Hygiene',
    line3: 'Solutions',
    description: 'Premium cleaning products, hygiene solutions and commercial equipment for industries, hospitals and commercial spaces.',
  },
  contact: { phone: '8857854105', whatsapp: '918857854105', email: '', address: '', hours: '' },
  footer: { intro: '', copyrightHolder: 'HORECA ENTERPRISES' },
  // Empty placeholders so sections render safely before the API responds.
  about: {},
  mission_vision: {},
  why_choose: { items: [] },
  equipment: { items: [] },
  social: { links: [] },
}

const SiteContentContext = createContext({ content: fallback, loading: true, error: null })

export function SiteContentProvider({ children }) {
  const state = useAsync(() => publicApi.content(), [])
  const value = useMemo(() => {
    const merged = { ...fallback }
    if (state.data) {
      for (const key of Object.keys(state.data)) merged[key] = { ...(fallback[key] || {}), ...(state.data[key] || {}) }
    }
    return { content: merged, loading: state.loading, error: state.error, apiContent: state.data }
  }, [state.data, state.loading, state.error])
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>
}

export const useSiteContent = () => useContext(SiteContentContext)
