# HORECA Enterprises — Website and Super Admin Dashboard

A premium corporate website for HORECA Enterprises (housekeeping and hygiene products) with a single-administrator dashboard for managing products, categories, industries, enquiries and website content.

## Features

- **Public website:** hero, About Us, eight product categories, searchable product catalogue with detail dialog, eight industries, equipment and solutions, Why Choose HORECA, contact section with validated enquiry form and WhatsApp link, footer.
- **Enquiries:** "Enquire now" opens a prefilled form that is saved to the database. Success is shown only after the server confirms the save.
- **Super Admin dashboard** (`/admin/login`, `/admin/dashboard`): overview statistics, product / category / industry CRUD with image uploads, enquiry management (pending, contacted, completed, delete), editable website content, password change.
- **Security:** single administrator only (no signup), scrypt password hashing, server-side sessions with hashed tokens, HttpOnly + SameSite=Strict cookies, login rate limiting, CSRF header on admin requests, upload type checks by file signature.

## Requirements

- Node.js 22.5 or newer (uses the built-in `node:sqlite` module)
- Chromium (only for the browser test suite)

## Installation

```bash
git clone https://github.com/balajibansude/Horeca.git
cd Horeca
npm install
cp .env.example .env
```

Edit `.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | API and production server port (default `4000`) |
| `DATABASE_PATH` | SQLite file (default `./data/horeca.db`, created automatically) |
| `UPLOAD_DIR` | Uploaded images folder (default `./uploads`) |
| `ADMIN_EMAIL` | Email of the single administrator |
| `ADMIN_PASSWORD` | Initial password, used only when the first administrator is created (12+ characters) |
| `SESSION_HOURS` | Admin session length (default `8`) |
| `ENQUIRY_LIMIT_PER_HOUR` | Public enquiries allowed per network per hour (default `10`) |
| `COOKIE_SECURE` | Force secure cookies on or off (on automatically when `NODE_ENV=production`) |

## Running

Development (API on port 4000 and Vite on port 5173):

```bash
npm run dev
```

Open http://localhost:5173 for the website and http://localhost:5173/admin/login for the dashboard.

Production:

```bash
npm run build
npm start
```

The API serves the built site and dashboard on `PORT`.

## Administrator setup

1. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then start the server. The administrator account is created once, on the first start.
2. Sign in at `/admin/login` and change the password under **Settings**.
3. Remove `ADMIN_PASSWORD` from `.env`. It is not read again after the account exists.
4. To reset the password from the command line (this also signs out all sessions):

```bash
ADMIN_EMAIL=you@example.com ADMIN_NEW_PASSWORD='a-new-long-passphrase' npm run admin:set
```

There is no signup page and no way to create additional administrator accounts.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API with auto-reload plus Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm start` | Run the production server |
| `npm test` | Backend API tests (auth, CRUD, enquiries, uploads, rate limits) |
| `npm run test:e2e` | Browser tests with Chromium (needs the server running and `ADMIN_PASSWORD` in `.env`; set `CHROME_PATH` if Chromium is not at `/usr/bin/chromium`) |
| `npm run admin:set` | Reset the administrator password |

## Project structure

```
server/                 Express API, SQLite schema and seed data, auth, uploads, tests
  routes/public.js      Public content, catalogue and enquiry endpoints
  routes/admin.js       Protected admin endpoints
  test/                 api.test.js (node:test) and e2e.mjs (browser)
src/                    React site and dashboard (Vite, Tailwind CSS)
  components/public/    Public website sections
  pages/admin/          Dashboard pages
public/images/          Local product, category and equipment images
```

Data is stored in SQLite at `DATABASE_PATH`. The first start creates the schema and seeds starter categories, products, industries and content, marked as placeholders to review.

## Before going live

- Replace placeholder contact details (email, address, hours), company background, mission and vision text and the privacy policy in the dashboard.
- Confirm the WhatsApp country code in **Content → Contact**.
- Verify product specifications and mark them verified in the dashboard.
- Upload real product photos to replace the illustrations in `public/images/` and the dashboard.
- Serve over HTTPS and set `NODE_ENV=production`.
- Login limits and sessions are held in memory, so they reset when the server restarts. Use a shared store if you run several instances.

## Security notes

- Never commit `.env`, the `data/` folder, `uploads/`, or any password.
- Enquiries contain customer details. Keep `data/` backed up and private.
