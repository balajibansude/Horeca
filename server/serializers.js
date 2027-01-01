const parseJson = (value, fallback) => {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'object') return value
  try {
    const parsed = JSON.parse(value)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

export function categoryRow(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.image_url,
    visible: Boolean(row.visible),
    sortOrder: row.sort_order,
    productCount: row.product_count ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function productRow(row) {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    category: row.category_id
      ? { id: row.category_id, name: row.category_name, slug: row.category_slug }
      : null,
    shortDescription: row.short_description,
    description: row.description,
    features: parseJson(row.features, []),
    specs: parseJson(row.specs, []),
    sizeCapacity: row.size_capacity,
    imageUrl: row.image_url,
    visible: Boolean(row.visible),
    specsVerified: Boolean(row.specs_verified),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function industryRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: row.icon,
    solutions: parseJson(row.solutions, []),
    imageUrl: row.image_url,
    visible: Boolean(row.visible),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function enquiryRow(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    company: row.company,
    phone: row.phone,
    email: row.email,
    interest: row.interest,
    productId: row.product_id,
    productName: row.product_name,
    message: row.message,
    source: row.source,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function contentObject(rows) {
  const out = {}
  for (const row of rows) out[row.key] = parseJson(row.value, null)
  return out
}
