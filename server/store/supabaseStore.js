import { seedCategories, seedContent, seedIndustries, seedProducts } from '../seed.js'
import { HttpError, slugify } from '../validation.js'

const PRODUCT_WITH_CATEGORY = '*, category:categories(id, name, slug, visible)'

function flattenProduct(row) {
  if (!row) return null
  const category = row.category || null
  const { category: _ignored, ...rest } = row
  return {
    ...rest,
    category_name: category?.name ?? null,
    category_slug: category?.slug ?? null,
    category_visible: category ? Boolean(category.visible) : true,
  }
}

function isUniqueError(error) {
  return error?.code === '23505' || String(error?.message || '').includes('duplicate key value')
}

function throwIfError(error) {
  if (error) throw error
}

function throwUniqueOrError(error, field = 'slug') {
  if (!error) return
  if (isUniqueError(error)) {
    throw new HttpError(409, 'That value is already in use.', { [field]: 'This value is already in use.' })
  }
  throw error
}

function toProductWrite(data) {
  return {
    name: data.name,
    category_id: data.categoryId,
    short_description: data.shortDescription,
    description: data.description,
    features: data.features,
    specs: data.specs,
    size_capacity: data.sizeCapacity,
    image_url: data.imageUrl,
    visible: Boolean(data.visible),
    specs_verified: Boolean(data.specsVerified),
    sort_order: data.sortOrder,
  }
}

function toIndustryWrite(data) {
  return {
    name: data.name,
    description: data.description,
    icon: data.icon,
    solutions: data.solutions,
    image_url: data.imageUrl,
    visible: Boolean(data.visible),
    sort_order: data.sortOrder,
  }
}

export function createSupabaseStore(supabase) {
  return {
    kind: 'supabase',
    supabase,

    async getAdmin() {
      const { data, error } = await supabase
        .from('admin')
        .select('id, email, password_hash')
        .eq('id', 1)
        .maybeSingle()
      throwIfError(error)
      return data || null
    },

    async createAdmin({ email, passwordHash, updatedAt }) {
      const { error } = await supabase
        .from('admin')
        .insert({ id: 1, email, password_hash: passwordHash, updated_at: updatedAt })
      throwIfError(error)
    },

    async upsertAdmin({ email, passwordHash, updatedAt }) {
      const { error } = await supabase
        .from('admin')
        .upsert({ id: 1, email, password_hash: passwordHash, updated_at: updatedAt }, { onConflict: 'id' })
      throwIfError(error)
    },

    async updateAdminPassword({ passwordHash, updatedAt }) {
      const { error } = await supabase
        .from('admin')
        .update({ password_hash: passwordHash, updated_at: updatedAt })
        .eq('id', 1)
      throwIfError(error)
    },

    async createSession({ tokenHash, expiresAt, createdAt }) {
      const { error: cleanupError } = await supabase.from('sessions').delete().lt('expires_at', Date.now())
      throwIfError(cleanupError)
      const { error } = await supabase
        .from('sessions')
        .insert({ token_hash: tokenHash, expires_at: expiresAt, created_at: createdAt })
      throwIfError(error)
    },

    async findSession(tokenHash) {
      const { data, error } = await supabase
        .from('sessions')
        .select('token_hash, expires_at')
        .eq('token_hash', tokenHash)
        .maybeSingle()
      throwIfError(error)
      if (!data || Number(data.expires_at) < Date.now()) return null
      return { token_hash: data.token_hash, expires_at: Number(data.expires_at) }
    },

    async deleteSession(tokenHash) {
      const { error } = await supabase.from('sessions').delete().eq('token_hash', tokenHash)
      throwIfError(error)
    },

    async deleteAllSessions() {
      const { error } = await supabase.from('sessions').delete().not('token_hash', 'is', null)
      throwIfError(error)
    },

    async listContent() {
      const { data, error } = await supabase.from('site_content').select('key, value')
      throwIfError(error)
      return data || []
    },

    async upsertContent({ key, value, updatedAt }) {
      const { error } = await supabase
        .from('site_content')
        .upsert({ key, value, updated_at: updatedAt }, { onConflict: 'key' })
      throwIfError(error)
    },

    async listPublicCategories() {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('visible', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
      throwIfError(error)
      return data || []
    },

    async listAdminCategories() {
      const { data, error } = await supabase
        .from('categories')
        .select('*, products(count)')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
      throwIfError(error)
      return (data || []).map(({ products, ...rest }) => ({
        ...rest,
        product_count: Number(products?.[0]?.count ?? 0),
      }))
    },

    async getCategory(id) {
      const { data, error } = await supabase.from('categories').select('*').eq('id', id).maybeSingle()
      throwIfError(error)
      return data || null
    },

    async createCategory(input, now) {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          name: input.name,
          slug: input.slug,
          description: input.description,
          image_url: input.imageUrl,
          visible: Boolean(input.visible),
          sort_order: input.sortOrder,
          created_at: now,
          updated_at: now,
        })
        .select('*')
        .single()
      throwUniqueOrError(error, 'slug')
      return data
    },

    async updateCategory(id, input, now) {
      const { data, error } = await supabase
        .from('categories')
        .update({
          name: input.name,
          slug: input.slug,
          description: input.description,
          image_url: input.imageUrl,
          visible: Boolean(input.visible),
          sort_order: input.sortOrder,
          updated_at: now,
        })
        .eq('id', id)
        .select('*')
        .maybeSingle()
      throwUniqueOrError(error, 'slug')
      return data || null
    },

    async countProductsInCategory(id) {
      const { count, error } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', id)
      throwIfError(error)
      return Number(count || 0)
    },

    async deleteCategory(id) {
      const { data, error } = await supabase.from('categories').delete().eq('id', id).select('id')
      throwIfError(error)
      return (data?.length || 0) > 0
    },

    async listPublicProducts({ category, q } = {}) {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_WITH_CATEGORY)
        .eq('visible', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
      throwIfError(error)

      const slugFilter = category ? String(category).slice(0, 80) : ''
      const term = q ? String(q).slice(0, 100).toLowerCase() : ''

      return (data || [])
        .map(flattenProduct)
        .filter((row) => row.category_id == null || row.category_visible)
        .filter((row) => (!slugFilter ? true : row.category_slug === slugFilter))
        .filter((row) => {
          if (!term) return true
          return (
            String(row.name || '').toLowerCase().includes(term) ||
            String(row.short_description || '').toLowerCase().includes(term) ||
            String(row.size_capacity || '').toLowerCase().includes(term)
          )
        })
    },

    async getPublicProduct(id) {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_WITH_CATEGORY)
        .eq('id', id)
        .eq('visible', true)
        .maybeSingle()
      throwIfError(error)
      if (!data) return null
      const flat = flattenProduct(data)
      if (flat.category_id != null && !flat.category_visible) return null
      return flat
    },

    async listAdminProducts() {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_WITH_CATEGORY)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
      throwIfError(error)
      return (data || []).map(flattenProduct)
    },

    async getAdminProduct(id) {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_WITH_CATEGORY)
        .eq('id', id)
        .maybeSingle()
      throwIfError(error)
      return flattenProduct(data)
    },

    async createProduct(input, now) {
      const { data, error } = await supabase
        .from('products')
        .insert({ ...toProductWrite(input), created_at: now, updated_at: now })
        .select(PRODUCT_WITH_CATEGORY)
        .single()
      throwIfError(error)
      return flattenProduct(data)
    },

    async updateProduct(id, input, now) {
      const { data, error } = await supabase
        .from('products')
        .update({ ...toProductWrite(input), updated_at: now })
        .eq('id', id)
        .select(PRODUCT_WITH_CATEGORY)
        .maybeSingle()
      throwIfError(error)
      return flattenProduct(data)
    },

    async deleteProduct(id) {
      const { data, error } = await supabase.from('products').delete().eq('id', id).select('id')
      throwIfError(error)
      return (data?.length || 0) > 0
    },

    async listPublicIndustries() {
      const { data, error } = await supabase
        .from('industries')
        .select('*')
        .eq('visible', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
      throwIfError(error)
      return data || []
    },

    async listAdminIndustries() {
      const { data, error } = await supabase
        .from('industries')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
      throwIfError(error)
      return data || []
    },

    async getIndustry(id) {
      const { data, error } = await supabase.from('industries').select('*').eq('id', id).maybeSingle()
      throwIfError(error)
      return data || null
    },

    async createIndustry(input, now) {
      const { data, error } = await supabase
        .from('industries')
        .insert({ ...toIndustryWrite(input), created_at: now, updated_at: now })
        .select('*')
        .single()
      throwIfError(error)
      return data
    },

    async updateIndustry(id, input, now) {
      const { data, error } = await supabase
        .from('industries')
        .update({ ...toIndustryWrite(input), updated_at: now })
        .eq('id', id)
        .select('*')
        .maybeSingle()
      throwIfError(error)
      return data || null
    },

    async deleteIndustry(id) {
      const { data, error } = await supabase.from('industries').delete().eq('id', id).select('id')
      throwIfError(error)
      return (data?.length || 0) > 0
    },

    async createEnquiry(input, now) {
      const { data, error } = await supabase
        .from('enquiries')
        .insert({
          full_name: input.fullName,
          company: input.company,
          phone: input.phone,
          email: input.email,
          interest: input.interest,
          product_id: input.productId,
          product_name: input.productName,
          message: input.message,
          source: input.source,
          status: 'pending',
          created_at: now,
          updated_at: now,
        })
        .select('id, created_at')
        .single()
      throwIfError(error)
      return data
    },

    async listEnquiries({ status, q } = {}) {
      let query = supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(q ? 1000 : 200)
      if (['pending', 'contacted', 'completed'].includes(status)) {
        query = query.eq('status', status)
      }
      const { data, error } = await query
      throwIfError(error)
      const rows = data || []
      if (!q) return rows
      const term = String(q).slice(0, 100).toLowerCase()
      return rows
        .filter(
          (row) =>
            String(row.full_name || '').toLowerCase().includes(term) ||
            String(row.company || '').toLowerCase().includes(term) ||
            String(row.phone || '').includes(term) ||
            String(row.product_name || '').toLowerCase().includes(term),
        )
        .slice(0, 200)
    },

    async getEnquiry(id) {
      const { data, error } = await supabase.from('enquiries').select('*').eq('id', id).maybeSingle()
      throwIfError(error)
      return data || null
    },

    async updateEnquiryStatus(id, status, now) {
      const { data, error } = await supabase
        .from('enquiries')
        .update({ status, updated_at: now })
        .eq('id', id)
        .select('*')
        .maybeSingle()
      throwIfError(error)
      return data || null
    },

    async deleteEnquiry(id) {
      const { data, error } = await supabase.from('enquiries').delete().eq('id', id).select('id')
      throwIfError(error)
      return (data?.length || 0) > 0
    },

    async getStats() {
      const countQuery = (table, filter) => {
        let q = supabase.from(table).select('id', { count: 'exact', head: true })
        if (filter) q = filter(q)
        return q
      }
      const [
        totalProducts,
        visibleProducts,
        totalCategories,
        totalIndustries,
        totalEnquiries,
        pendingEnquiries,
        recentEnquiries,
        recentProducts,
      ] = await Promise.all([
        countQuery('products'),
        countQuery('products', (q) => q.eq('visible', true)),
        countQuery('categories'),
        countQuery('industries'),
        countQuery('enquiries'),
        countQuery('enquiries', (q) => q.eq('status', 'pending')),
        supabase.from('enquiries').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(5),
        supabase.from('products').select(PRODUCT_WITH_CATEGORY).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(5),
      ])

      for (const r of [totalProducts, visibleProducts, totalCategories, totalIndustries, totalEnquiries, pendingEnquiries, recentEnquiries, recentProducts]) {
        throwIfError(r.error)
      }

      return {
        totalProducts: Number(totalProducts.count || 0),
        visibleProducts: Number(visibleProducts.count || 0),
        totalCategories: Number(totalCategories.count || 0),
        totalIndustries: Number(totalIndustries.count || 0),
        totalEnquiries: Number(totalEnquiries.count || 0),
        pendingEnquiries: Number(pendingEnquiries.count || 0),
        recentEnquiries: recentEnquiries.data || [],
        recentProducts: (recentProducts.data || []).map(flattenProduct),
      }
    },

    async seedIfNeeded() {
      const { data: done, error } = await supabase.from('meta').select('value').eq('key', 'seeded').maybeSingle()
      throwIfError(error)
      if (done) return false

      const now = new Date().toISOString()
      const categoryRows = seedCategories.map((c, index) => ({
        name: c.name,
        slug: slugify(c.name),
        description: c.description,
        image_url: c.imageUrl,
        visible: true,
        sort_order: index,
        created_at: now,
        updated_at: now,
      }))
      const { data: insertedCats, error: catError } = await supabase.from('categories').insert(categoryRows).select('id, name')
      throwIfError(catError)
      const catIds = new Map((insertedCats || []).map((c) => [c.name, c.id]))

      const productRows = seedProducts.map((p, index) => ({
        name: p.name,
        category_id: catIds.get(p.category) ?? null,
        short_description: p.shortDescription,
        description: p.description,
        features: p.features,
        specs: p.specs,
        size_capacity: p.sizeCapacity,
        image_url: p.imageUrl,
        visible: true,
        specs_verified: false,
        sort_order: index,
        created_at: now,
        updated_at: now,
      }))
      const { error: prodError } = await supabase.from('products').insert(productRows)
      throwIfError(prodError)

      const industryRows = seedIndustries.map((i, index) => ({
        name: i.name,
        description: i.description,
        icon: i.icon,
        solutions: i.solutions,
        image_url: i.imageUrl || '',
        visible: true,
        sort_order: index,
        created_at: now,
        updated_at: now,
      }))
      const { error: indError } = await supabase.from('industries').insert(industryRows)
      throwIfError(indError)

      const contentRows = Object.entries(seedContent).map(([key, value]) => ({
        key,
        value,
        updated_at: now,
      }))
      const { error: contentError } = await supabase.from('site_content').upsert(contentRows, { onConflict: 'key' })
      throwIfError(contentError)

      const { error: metaError } = await supabase.from('meta').upsert({ key: 'seeded', value: now }, { onConflict: 'key' })
      throwIfError(metaError)
      return true
    },

    close() {},
  }
}
