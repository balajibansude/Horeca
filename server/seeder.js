import { seedCategories, seedContent, seedIndustries, seedProducts } from './seed.js'
import { slugify } from './validation.js'

/** Inserts starter content once. A meta flag prevents re-seeding after the admin deletes items. */
export function seedIfNeeded(db) {
  const done = db.prepare("SELECT value FROM meta WHERE key = 'seeded'").get()
  if (done) return false

  const now = new Date().toISOString()
  db.exec('BEGIN')
  try {
    const insertCategory = db.prepare(
      `INSERT INTO categories (name, slug, description, image_url, visible, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
    )
    const categoryIds = new Map()
    seedCategories.forEach((category, index) => {
      const result = insertCategory.run(category.name, slugify(category.name), category.description, category.imageUrl, index, now, now)
      categoryIds.set(category.name, Number(result.lastInsertRowid))
    })

    const insertProduct = db.prepare(
      `INSERT INTO products (name, category_id, short_description, description, features, specs, size_capacity, image_url,
         visible, specs_verified, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`,
    )
    seedProducts.forEach((product, index) => {
      insertProduct.run(
        product.name,
        categoryIds.get(product.category) ?? null,
        product.shortDescription,
        product.description,
        JSON.stringify(product.features),
        JSON.stringify(product.specs),
        product.sizeCapacity,
        product.imageUrl,
        index,
        now,
        now,
      )
    })

    const insertIndustry = db.prepare(
      `INSERT INTO industries (name, description, icon, solutions, image_url, visible, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    )
    seedIndustries.forEach((industry, index) => {
      insertIndustry.run(
        industry.name,
        industry.description,
        industry.icon,
        JSON.stringify(industry.solutions),
        industry.imageUrl || '',
        index,
        now,
        now,
      )
    })

    const insertContent = db.prepare('INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)')
    for (const [key, value] of Object.entries(seedContent)) {
      insertContent.run(key, JSON.stringify(value), now)
    }

    db.prepare("INSERT INTO meta (key, value) VALUES ('seeded', ?)").run(now)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return true
}
