import { seedIfNeeded as seedSqlite } from '../seeder.js'
import { HttpError } from '../validation.js'

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`

const PUBLIC_PRODUCT_WHERE = `
  p.visible = 1 AND (p.category_id IS NULL OR c.visible = 1)
`

function uniqueViolation(error, fields) {
  if (String(error?.message).includes('UNIQUE constraint failed')) {
    const field = Object.keys(fields).find((key) => String(error.message).includes(fields[key]))
    throw new HttpError(409, 'That value is already in use.', { [field || 'name']: 'This value is already in use.' })
  }
  throw error
}

function productPayload(data) {
  return [
    data.name,
    data.categoryId,
    data.shortDescription,
    data.description,
    JSON.stringify(data.features),
    JSON.stringify(data.specs),
    data.sizeCapacity,
    data.imageUrl,
    data.visible ? 1 : 0,
    data.specsVerified ? 1 : 0,
    data.sortOrder,
  ]
}

function industryPayload(data) {
  return [data.name, data.description, data.icon, JSON.stringify(data.solutions), data.imageUrl, data.visible ? 1 : 0, data.sortOrder]
}

export function createSqliteStore(db) {
  return {
    kind: 'sqlite',
    db,

    async getAdmin() {
      return db.prepare('SELECT id, email, password_hash FROM admin WHERE id = 1').get() || null
    },

    async createAdmin({ email, passwordHash, updatedAt }) {
      db.prepare('INSERT INTO admin (id, email, password_hash, updated_at) VALUES (1, ?, ?, ?)').run(email, passwordHash, updatedAt)
    },

    async upsertAdmin({ email, passwordHash, updatedAt }) {
      db.prepare(
        `INSERT INTO admin (id, email, password_hash, updated_at) VALUES (1, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash, updated_at = excluded.updated_at`,
      ).run(email, passwordHash, updatedAt)
    },

    async updateAdminPassword({ passwordHash, updatedAt }) {
      db.prepare('UPDATE admin SET password_hash = ?, updated_at = ? WHERE id = 1').run(passwordHash, updatedAt)
    },

    async createSession({ tokenHash, expiresAt, createdAt }) {
      db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now())
      db.prepare('INSERT INTO sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)').run(tokenHash, expiresAt, createdAt)
    },

    async findSession(tokenHash) {
      const row = db.prepare('SELECT token_hash, expires_at FROM sessions WHERE token_hash = ?').get(tokenHash)
      if (!row || row.expires_at < Date.now()) return null
      return row
    },

    async deleteSession(tokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
    },

    async deleteAllSessions() {
      db.prepare('DELETE FROM sessions').run()
    },

    async listContent() {
      return db.prepare('SELECT key, value FROM site_content').all()
    },

    async upsertContent({ key, value, updatedAt }) {
      db.prepare(
        `INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      ).run(key, JSON.stringify(value), updatedAt)
    },

    async listPublicCategories() {
      return db.prepare('SELECT * FROM categories WHERE visible = 1 ORDER BY sort_order, id').all()
    },

    async listAdminCategories() {
      return db
        .prepare(
          `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
           FROM categories c ORDER BY c.sort_order, c.id`,
        )
        .all()
    },

    async getCategory(id) {
      return db.prepare('SELECT * FROM categories WHERE id = ?').get(id) || null
    },

    async createCategory(data, now) {
      try {
        const result = db
          .prepare(
            `INSERT INTO categories (name, slug, description, image_url, visible, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(data.name, data.slug, data.description, data.imageUrl, data.visible ? 1 : 0, data.sortOrder, now, now)
        return db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid))
      } catch (error) {
        uniqueViolation(error, { slug: 'categories.slug' })
      }
    },

    async updateCategory(id, data, now) {
      if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(id)) return null
      try {
        db.prepare(
          `UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, visible = ?, sort_order = ?, updated_at = ? WHERE id = ?`,
        ).run(data.name, data.slug, data.description, data.imageUrl, data.visible ? 1 : 0, data.sortOrder, now, id)
      } catch (error) {
        uniqueViolation(error, { slug: 'categories.slug' })
      }
      return db.prepare('SELECT * FROM categories WHERE id = ?').get(id)
    },

    async countProductsInCategory(id) {
      return db.prepare('SELECT COUNT(*) AS n FROM products WHERE category_id = ?').get(id).n
    },

    async deleteCategory(id) {
      const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id)
      return result.changes > 0
    },

    async listPublicProducts({ category, q } = {}) {
      const clauses = [PUBLIC_PRODUCT_WHERE]
      const params = []
      if (category) {
        clauses.push('c.slug = ?')
        params.push(String(category).slice(0, 80))
      }
      if (q) {
        const term = `%${String(q).slice(0, 100).toLowerCase()}%`
        clauses.push('(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.size_capacity) LIKE ?)')
        params.push(term, term, term)
      }
      return db.prepare(`${PRODUCT_SELECT} WHERE ${clauses.join(' AND ')} ORDER BY p.sort_order, p.id`).all(...params)
    },

    async getPublicProduct(id) {
      return db.prepare(`${PRODUCT_SELECT} WHERE p.id = ? AND ${PUBLIC_PRODUCT_WHERE}`).get(id) || null
    },

    async listAdminProducts() {
      return db.prepare(`${PRODUCT_SELECT} ORDER BY p.sort_order, p.id`).all()
    },

    async getAdminProduct(id) {
      return db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id) || null
    },

    async createProduct(data, now) {
      const result = db
        .prepare(
          `INSERT INTO products (name, category_id, short_description, description, features, specs, size_capacity, image_url,
             visible, specs_verified, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(...productPayload(data), now, now)
      return db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(Number(result.lastInsertRowid))
    },

    async updateProduct(id, data, now) {
      if (!db.prepare('SELECT id FROM products WHERE id = ?').get(id)) return null
      db.prepare(
        `UPDATE products SET name = ?, category_id = ?, short_description = ?, description = ?, features = ?, specs = ?,
           size_capacity = ?, image_url = ?, visible = ?, specs_verified = ?, sort_order = ?, updated_at = ?
         WHERE id = ?`,
      ).run(...productPayload(data), now, id)
      return db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id)
    },

    async deleteProduct(id) {
      const result = db.prepare('DELETE FROM products WHERE id = ?').run(id)
      return result.changes > 0
    },

    async listPublicIndustries() {
      return db.prepare('SELECT * FROM industries WHERE visible = 1 ORDER BY sort_order, id').all()
    },

    async listAdminIndustries() {
      return db.prepare('SELECT * FROM industries ORDER BY sort_order, id').all()
    },

    async getIndustry(id) {
      return db.prepare('SELECT * FROM industries WHERE id = ?').get(id) || null
    },

    async createIndustry(data, now) {
      const result = db
        .prepare(
          `INSERT INTO industries (name, description, icon, solutions, image_url, visible, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(...industryPayload(data), now, now)
      return db.prepare('SELECT * FROM industries WHERE id = ?').get(Number(result.lastInsertRowid))
    },

    async updateIndustry(id, data, now) {
      if (!db.prepare('SELECT id FROM industries WHERE id = ?').get(id)) return null
      db.prepare(
        `UPDATE industries SET name = ?, description = ?, icon = ?, solutions = ?, image_url = ?, visible = ?, sort_order = ?, updated_at = ?
         WHERE id = ?`,
      ).run(...industryPayload(data), now, id)
      return db.prepare('SELECT * FROM industries WHERE id = ?').get(id)
    },

    async deleteIndustry(id) {
      const result = db.prepare('DELETE FROM industries WHERE id = ?').run(id)
      return result.changes > 0
    },

    async createEnquiry(data, now) {
      const result = db
        .prepare(
          `INSERT INTO enquiries (full_name, company, phone, email, interest, product_id, product_name, message, source, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
        )
        .run(
          data.fullName,
          data.company,
          data.phone,
          data.email,
          data.interest,
          data.productId,
          data.productName,
          data.message,
          data.source,
          now,
          now,
        )
      return db.prepare('SELECT id, created_at FROM enquiries WHERE id = ?').get(Number(result.lastInsertRowid))
    },

    async listEnquiries({ status, q } = {}) {
      const clauses = []
      const params = []
      if (['pending', 'contacted', 'completed'].includes(status)) {
        clauses.push('status = ?')
        params.push(status)
      }
      if (q) {
        const term = `%${String(q).slice(0, 100).toLowerCase()}%`
        clauses.push('(LOWER(full_name) LIKE ? OR LOWER(company) LIKE ? OR phone LIKE ? OR LOWER(product_name) LIKE ?)')
        params.push(term, term, term, term)
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
      return db.prepare(`SELECT * FROM enquiries ${where} ORDER BY created_at DESC, id DESC LIMIT 200`).all(...params)
    },

    async getEnquiry(id) {
      return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) || null
    },

    async updateEnquiryStatus(id, status, now) {
      const result = db.prepare('UPDATE enquiries SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id)
      if (!result.changes) return null
      return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id)
    },

    async deleteEnquiry(id) {
      const result = db.prepare('DELETE FROM enquiries WHERE id = ?').run(id)
      return result.changes > 0
    },

    async getStats() {
      const count = (sql, ...params) => db.prepare(sql).get(...params).n
      return {
        totalProducts: count('SELECT COUNT(*) AS n FROM products'),
        visibleProducts: count('SELECT COUNT(*) AS n FROM products WHERE visible = 1'),
        totalCategories: count('SELECT COUNT(*) AS n FROM categories'),
        totalIndustries: count('SELECT COUNT(*) AS n FROM industries'),
        totalEnquiries: count('SELECT COUNT(*) AS n FROM enquiries'),
        pendingEnquiries: count("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'pending'"),
        recentEnquiries: db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC, id DESC LIMIT 5').all(),
        recentProducts: db.prepare(`${PRODUCT_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT 5`).all(),
      }
    },

    async seedIfNeeded() {
      return seedSqlite(db)
    },

    close() {
      db.close()
    },
  }
}
