import { publicApi } from '../../lib/api.js'
import { useAsync } from '../../lib/hooks.js'

// Shared loaders so the header, categories and catalogue reuse one request each.
const cache = {}
function cached(key, loader) {
  if (!cache[key]) cache[key] = loader().catch((error) => {
    delete cache[key]
    throw error
  })
  return cache[key]
}

export const useCategories = () => useAsync(() => cached('categories', publicApi.categories), [])
export const useIndustries = () => useAsync(() => cached('industries', publicApi.industries), [])
export const useProducts = () => useAsync(() => publicApi.products(), [])
