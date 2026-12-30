// Thin wrapper around fetch. Admin calls send the X-Requested-With header the server requires.
export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

function parse(text) {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function request(method, url, { body, form, admin = false } = {}) {
  const headers = {}
  if (admin) headers['X-Requested-With'] = 'horeca-admin'
  let payload
  if (form) {
    payload = form
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' })
  } catch {
    throw new ApiError('Network error. Check your connection and try again.', 0)
  }
  const data = parse(await res.text())
  // A session that expires mid-use sends the dashboard back to sign-in.
  if (res.status === 401 && admin && url !== '/api/admin/login') {
    window.dispatchEvent(new Event('horeca:unauthorised'))
  }
  if (res.status === 404 && !data) {
    // Not JSON: the request never reached the API, so the page is not served with the API proxy.
    throw new ApiError(
      `The sign-in service was not found (404 at ${url}). Open the site at http://localhost:5173 (npm run dev) or http://localhost:4000 (npm start).`,
      404,
    )
  }
  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status}).`, res.status, data?.fields || {})
  }
  return data
}

const query = (params) => {
  const search = new URLSearchParams(Object.entries(params).filter(([, v]) => v))
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const publicApi = {
  content: () => request('GET', '/api/content'),
  categories: () => request('GET', '/api/categories'),
  industries: () => request('GET', '/api/industries'),
  products: (params = {}) => request('GET', `/api/products${query(params)}`),
  submitEnquiry: (body) => request('POST', '/api/enquiries', { body }),
}

const crud = (base) => ({
  list: () => request('GET', `/api/admin/${base}`, { admin: true }),
  create: (body) => request('POST', `/api/admin/${base}`, { body, admin: true }),
  update: (id, body) => request('PUT', `/api/admin/${base}/${id}`, { body, admin: true }),
  remove: (id) => request('DELETE', `/api/admin/${base}/${id}`, { admin: true }),
})

export const adminApi = {
  login: (body) => request('POST', '/api/admin/login', { body, admin: true }),
  logout: () => request('POST', '/api/admin/logout', { admin: true }),
  me: () => request('GET', '/api/admin/me', { admin: true }),
  changePassword: (body) => request('POST', '/api/admin/password', { body, admin: true }),
  stats: () => request('GET', '/api/admin/stats', { admin: true }),
  products: crud('products'),
  categories: crud('categories'),
  industries: crud('industries'),
  enquiries: {
    list: (params = {}) => request('GET', `/api/admin/enquiries${query(params)}`, { admin: true }),
    get: (id) => request('GET', `/api/admin/enquiries/${id}`, { admin: true }),
    setStatus: (id, status) => request('PATCH', `/api/admin/enquiries/${id}`, { body: { status }, admin: true }),
    remove: (id) => request('DELETE', `/api/admin/enquiries/${id}`, { admin: true }),
  },
  content: {
    list: () => request('GET', '/api/admin/content', { admin: true }),
    save: (key, value) => request('PUT', `/api/admin/content/${key}`, { body: { value }, admin: true }),
  },
  upload: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('POST', '/api/admin/uploads', { form, admin: true })
  },
}
