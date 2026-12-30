// Browser end-to-end checks against a running dev or production server.
// Usage: node --env-file-if-exists=.env server/test/e2e.mjs
// Requires ADMIN_PASSWORD (the administrator password) and a Chromium binary (CHROME_PATH).
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.com'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
const SHOTS = process.env.SCREENSHOT_DIR || path.join(process.cwd(), 'screenshots')
const TAG = `E2E ${Date.now().toString(36)}`

if (!ADMIN_PASSWORD) {
  console.error('Set ADMIN_PASSWORD (for example via .env) before running the browser tests.')
  process.exit(1)
}
fs.mkdirSync(SHOTS, { recursive: true })

const results = []
async function check(name, fn) {
  try {
    await fn()
    results.push({ name, ok: true })
    console.log(`  ✔ ${name}`)
  } catch (error) {
    results.push({ name, ok: false, error: error.message })
    console.log(`  ✘ ${name}\n      ${error.message.split('\n')[0]}`)
  }
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-gpu'] })
const newPage = async (viewport = { width: 1536, height: 1024 }) => {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()))
  return page
}

const expect = (condition, message) => {
  if (!condition) throw new Error(message)
}

// ---------- Public site ----------
console.log('Public website')
const pub = await newPage()
await pub.goto(BASE, { waitUntil: 'networkidle' })

await check('home page shows hero headline and CTA buttons', async () => {
  await pub.getByRole('heading', { name: /Your Trusted Partner for/ }).waitFor()
  await pub.getByRole('link', { name: 'Explore Our Products' }).first().waitFor()
  await pub.getByRole('link', { name: 'Contact Us' }).first().waitFor()
})

await check('all major sections are present', async () => {
  for (const id of ['about', 'products', 'catalogue', 'industries', 'equipment', 'why', 'contact']) {
    const count = await pub.locator(`#${id}`).count()
    expect(count === 1, `missing section #${id}`)
  }
})

await check('eight category cards load from the database', async () => {
  const cards = pub.locator('#products article')
  await cards.first().waitFor()
  expect((await cards.count()) === 8, `expected 8 category cards, found ${await cards.count()}`)
})

await check('product catalogue lists products', async () => {
  await pub.locator('#catalogue article').first().waitFor()
  expect((await pub.locator('#catalogue article').count()) >= 10, 'expected at least 10 product cards')
})

await check('category filter from a category card narrows the catalogue', async () => {
  await pub.locator('#products').getByRole('link', { name: 'Explore Products' }).first().click()
  await pub.waitForURL(/category=.*#catalogue/)
  await pub.getByText(/products? found in/).waitFor()
  const cards = await pub.locator('#catalogue article').count()
  expect(cards >= 1 && cards < 10, `expected a filtered subset, got ${cards}`)
})

await check('search narrows products and shows an empty state when nothing matches', async () => {
  await pub.getByRole('searchbox', { name: 'Search products' }).fill('zzz-no-match')
  await pub.getByText('No products match your search.').waitFor()
  await pub.getByRole('searchbox', { name: 'Search products' }).fill('')
})

await check('product detail dialog opens with specifications and enquiry button', async () => {
  await pub.getByRole('button', { name: 'View details' }).first().click()
  const dialog = pub.locator('dialog.product-dialog')
  await dialog.waitFor({ state: 'visible' })
  await dialog.getByRole('heading', { level: 2 }).waitFor()
  await dialog.getByRole('button', { name: 'Enquire now' }).waitFor()
  await pub.screenshot({ path: path.join(SHOTS, 'public-product-dialog.png') })
  await pub.keyboard.press('Escape')
})

await check('enquiry form validates required fields before sending', async () => {
  await pub.getByRole('button', { name: 'Enquire now' }).first().click()
  const dialog = pub.locator('dialog.enquiry-dialog')
  await dialog.waitFor({ state: 'visible' })
  await dialog.getByRole('button', { name: 'Send enquiry' }).click()
  await dialog.getByText('Enter your full name.').waitFor()
  await dialog.getByText(/Enter a phone number/).waitFor()
})

await check('enquiry form rejects a malformed phone number', async () => {
  const dialog = pub.locator('dialog.enquiry-dialog')
  await dialog.getByLabel('Full name').fill('E2E Tester')
  await dialog.getByLabel('Phone number').fill('12345')
  await dialog.getByLabel('Message').fill('This is a validation check message.')
  await dialog.getByRole('button', { name: 'Send enquiry' }).click()
  await dialog.getByText(/Enter 10 to 13 digits/).waitFor()
})

await check('valid product enquiry is saved and shows a success state', async () => {
  const dialog = pub.locator('dialog.enquiry-dialog')
  await dialog.getByLabel('Full name').fill('E2E Tester')
  await dialog.getByLabel('Phone number').fill('+91 98765 43210')
  await dialog.getByLabel('Company name').fill(TAG)
  await dialog.getByLabel('Message').fill(`${TAG}: please send pricing for this product.`)
  await dialog.getByRole('button', { name: 'Send enquiry' }).click()
  await pub.getByText('Thank you. Your enquiry has been received.').waitFor({ timeout: 8000 })
  await pub.keyboard.press('Escape')
})

await check('contact section form saves a general enquiry', async () => {
  const contact = pub.locator('#contact')
  await contact.scrollIntoViewIfNeeded()
  await contact.getByLabel('Full name').fill('E2E Contact')
  await contact.getByLabel('Phone number').fill('9876543210')
  await contact.getByLabel('Message').fill(`${TAG}: general enquiry from the contact form.`)
  await contact.getByRole('button', { name: 'Send enquiry' }).click()
  await contact.getByText('Thank you. Your enquiry has been received.').waitFor({ timeout: 8000 })
})

await check('header phone link and mobile-safe navigation exist', async () => {
  const phone = pub.locator('header a[href="tel:8857854105"]').first()
  expect(await phone.count() > 0, 'phone link missing')
})

await check('no uncaught page errors on the public site', async () => {
  const relevant = pub.errors.filter((e) => !/favicon|Failed to load resource/i.test(e))
  expect(relevant.length === 0, `console/page errors: ${relevant.join(' | ')}`)
})

await pub.goto(BASE, { waitUntil: 'networkidle' })
await pub.screenshot({ path: path.join(SHOTS, 'public-desktop-full.png'), fullPage: true })

// Responsive layout: no horizontal overflow at tablet and mobile widths.
for (const [label, width] of [['tablet', 1024], ['mobile', 390]]) {
  const page = await newPage({ width, height: 900 })
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await check(`no horizontal overflow at ${label} (${width}px)`, async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow <= 1, `page is ${overflow}px wider than the viewport`)
  })
  await page.screenshot({ path: path.join(SHOTS, `public-${label}-top.png`) })
  await page.close()
}

// Mobile navigation opens and closes
const mobile = await newPage({ width: 390, height: 844 })
await mobile.goto(BASE, { waitUntil: 'networkidle' })
await check('mobile menu opens and lists the navigation', async () => {
  await mobile.getByRole('button', { name: 'Open menu' }).click()
  await mobile.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Industries We Serve' }).waitFor({ state: 'visible' })
  await mobile.screenshot({ path: path.join(SHOTS, 'public-mobile-menu.png') })
})
await mobile.close()

// ---------- Admin ----------
console.log('Admin dashboard')
const admin = await newPage()

await check('dashboard redirects anonymous visitors to sign-in', async () => {
  await admin.goto(`${BASE}/admin/dashboard/products`, { waitUntil: 'networkidle' })
  await admin.waitForURL(/\/admin\/login/)
})

await check('wrong password shows an error and stays on the login page', async () => {
  await admin.getByLabel(/^Email\*?$/).fill(ADMIN_EMAIL)
  await admin.getByLabel(/^Password\*?$/).fill('definitely-wrong-password')
  await admin.getByRole('button', { name: 'Sign in' }).click()
  await admin.getByRole('alert').filter({ hasText: 'Incorrect email or password.' }).waitFor()
  expect(admin.url().includes('/admin/login'), 'should remain on login')
})

await check('login form validates empty and malformed fields', async () => {
  await admin.getByLabel(/^Email\*?$/).fill('not-an-email')
  await admin.getByLabel(/^Password\*?$/).fill('')
  await admin.getByRole('button', { name: 'Sign in' }).click()
  await admin.getByText('Enter a valid email address.').waitFor()
  await admin.getByText('Enter your password.').waitFor()
})

await check('show/hide password toggle works', async () => {
  await admin.getByLabel(/^Password\*?$/).fill('visible-check')
  await admin.getByRole('button', { name: 'Show password' }).click()
  expect((await admin.getByLabel(/^Password\*?$/).getAttribute('type')) === 'text', 'password not revealed')
  await admin.getByRole('button', { name: 'Hide password' }).click()
  await admin.getByLabel(/^Password\*?$/).fill('')
})

await check('correct credentials open the dashboard with live counts', async () => {
  await admin.getByLabel(/^Email\*?$/).fill(ADMIN_EMAIL)
  await admin.getByLabel(/^Password\*?$/).fill(ADMIN_PASSWORD)
  await admin.getByRole('button', { name: 'Sign in' }).click()
  await admin.waitForURL(/\/admin\/dashboard/)
  await admin.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await admin.waitForURL(/\/admin\/dashboard$/)
  await admin.getByText('Total products').waitFor()
  await admin.getByText('Recent enquiries').waitFor()
  await admin.screenshot({ path: path.join(SHOTS, 'admin-dashboard.png') })
})

const productName = `${TAG} Product`
await check('admin can add a product that appears on the public site', async () => {
  await admin.getByRole('link', { name: 'Products', exact: true }).click()
  await admin.getByRole('button', { name: 'Add product' }).first().click()
  const dialog = admin.locator('dialog.admin-modal')
  await dialog.getByLabel('Product name').fill(productName)
  await dialog.getByLabel('Category').selectOption({ label: 'Cleaning Chemicals' })
  await dialog.getByLabel('Short description').fill('Created by the end-to-end test.')
  await dialog.getByLabel('Key features').fill('First feature\nSecond feature')
  await dialog.getByLabel('Specifications', { exact: true }).fill('Pack size: 5 L')
  await dialog.getByRole('button', { name: 'Add product' }).click()
  await admin.getByText('Product saved.').waitFor()
  await admin.getByText(productName).first().waitFor()

  const pubCheck = await newPage()
  await pubCheck.goto(`${BASE}/?category=cleaning-chemicals#catalogue`, { waitUntil: 'networkidle' })
  await pubCheck.getByRole('heading', { name: productName }).waitFor({ timeout: 8000 })
  await pubCheck.getByRole('button', { name: 'View details' }).nth(0).waitFor()
  await pubCheck.close()
})

await check('product validation shows field errors from the server', async () => {
  await admin.getByRole('button', { name: 'Add product' }).first().click()
  const dialog = admin.locator('dialog.admin-modal')
  await dialog.getByLabel('Product name').fill('   ')
  await dialog.getByRole('button', { name: 'Add product' }).click()
  await dialog.getByText('Enter the product name.').waitFor()
  await admin.keyboard.press('Escape')
})

await check('hiding a product removes it from the public catalogue', async () => {
  const row = admin.locator('tr', { hasText: productName })
  await row.locator('label').filter({ has: admin.locator('input[type=checkbox]') }).first().click()
  await admin.waitForTimeout(600)
  const pubCheck = await newPage()
  await pubCheck.goto(`${BASE}/?category=cleaning-chemicals#catalogue`, { waitUntil: 'networkidle' })
  await pubCheck.getByText(/products? found in/).waitFor()
  expect((await pubCheck.getByRole('heading', { name: productName }).count()) === 0, 'hidden product still public')
  await pubCheck.close()
  await row.locator('label').filter({ has: admin.locator('input[type=checkbox]') }).first().click() // show it again so the next steps match
  await admin.waitForTimeout(400)
})

await check('enquiries list shows the test enquiry and status can be changed', async () => {
  await admin.getByRole('link', { name: 'Enquiries', exact: true }).click()
  const row = admin.locator('tr', { hasText: TAG })
  await row.first().waitFor({ timeout: 8000 })
  await row.first().click()
  const dialog = admin.locator('dialog.admin-modal')
  await dialog.getByRole('button', { name: 'Contacted', exact: true }).click()
  await admin.getByText(/marked as contacted/).waitFor()
  await admin.screenshot({ path: path.join(SHOTS, 'admin-enquiry-detail.png') })
})

await check('enquiry delete requires confirmation', async () => {
  const dialog = admin.locator('dialog.admin-modal')
  await dialog.getByRole('button', { name: 'Delete enquiry' }).click()
  await dialog.getByText('Delete this enquiry permanently?').waitFor()
  await dialog.getByRole('button', { name: 'Keep it' }).click()
  expect((await dialog.getByRole('button', { name: 'Delete enquiry' }).count()) === 1, 'confirm step not shown')
  await admin.keyboard.press('Escape')
})

await check('admin can delete the test product and enquiries', async () => {
  // Clean up through the UI: delete the product, then the enquiries created by this run.
  await admin.getByRole('link', { name: 'Products', exact: true }).click()
  await admin.getByRole('button', { name: `Delete ${productName}` }).click()
  await admin.getByRole('button', { name: 'Delete product' }).click()
  await admin.getByText(`"${productName}" was deleted.`).waitFor()

  await admin.getByRole('link', { name: 'Enquiries', exact: true }).click()
  for (let i = 0; i < 10; i += 1) {
    const row = admin.locator('tr', { hasText: TAG })
    if ((await row.count()) === 0) break
    await row.first().click()
    const dialog = admin.locator('dialog.admin-modal')
    await dialog.getByRole('button', { name: 'Delete enquiry' }).click()
    await dialog.getByRole('button', { name: 'Yes, delete' }).click()
    await admin.getByText('Enquiry deleted.').waitFor()
    await admin.waitForTimeout(300)
  }
})

await check('settings password form rejects mismatched confirmation', async () => {
  await admin.getByRole('link', { name: 'Settings' }).click()
  await admin.getByLabel(/^Current password/).fill(ADMIN_PASSWORD)
  await admin.getByLabel(/^New password\*?$/).fill('another long passphrase')
  await admin.getByLabel(/^Confirm new password/).fill('different long passphrase')
  await admin.getByRole('button', { name: 'Update password' }).click()
  await admin.getByText('The passwords do not match.').waitFor()
})

await check('logout ends the session and blocks the dashboard', async () => {
  await admin.getByRole('button', { name: 'Logout' }).click()
  await admin.waitForURL(/\/admin\/login/)
  await admin.goto(`${BASE}/admin/dashboard`, { waitUntil: 'networkidle' })
  await admin.waitForURL(/\/admin\/login/)
})

await check('no uncaught page errors in the dashboard', async () => {
  const relevant = admin.errors.filter((e) => !/favicon|Failed to load resource|401/i.test(e))
  expect(relevant.length === 0, `errors: ${relevant.join(' | ')}`)
})

await browser.close()

const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed.`)
if (failed.length) process.exit(1)
