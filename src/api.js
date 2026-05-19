const BASE      = '/api/papers'
const BASE_CAT  = '/api/categories'
const BASE_REQ  = '/api/requests'

export async function fetchPapers({
  skip = 0, take = 40, search = '', keyword = '', site = '',
  sort = 'loaded_at', order = 'desc',
  date_from = '', date_to = '', min_citations = ''
} = {}) {
  const params = new URLSearchParams()
  params.set('skip', skip)
  params.set('take', take)
  if (search)       params.set('search', search)
  if (keyword)      params.set('keyword', keyword)
  if (site)         params.set('site', site)
  if (date_from)    params.set('date_from', date_from)
  if (date_to)      params.set('date_to', date_to)
  if (min_citations) params.set('min_citations', min_citations)
  params.set('sort', sort)
  params.set('order', order)

  const res = await fetch(`${BASE}?${params}`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json() // { data: [...], totalCount }
}

export async function fetchPaperDetail(seq) {
  const res = await fetch(`${BASE}/${seq}`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function fetchSites() {
  const res = await fetch(`${BASE}/meta/sites`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json() // string[]
}

export async function fetchKeywords() {
  const res = await fetch(`${BASE}/meta/keywords`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json() // [{ keyword, cnt }]
}

export async function fetchStats() {
  const res = await fetch(`${BASE}/meta/stats`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

// --- 분석 유형 (카테고리) ---
export async function fetchCategories() {
  const res = await fetch(BASE_CAT)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function createCategory(body) {
  const res = await fetch(BASE_CAT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

// --- 분석 의뢰 ---
export async function fetchRequests({ skip = 0, take = 50, status = '' } = {}) {
  const p = new URLSearchParams({ skip, take })
  if (status) p.set('status', status)
  const res = await fetch(`${BASE_REQ}?${p}`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json() // { data, totalCount }
}

export async function createRequest(body) {
  const res = await fetch(BASE_REQ, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function updateRequest(id, body) {
  const res = await fetch(`${BASE_REQ}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function deleteRequest(id) {
  const res = await fetch(`${BASE_REQ}/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function fetchRequestPapers(id) {
  const res = await fetch(`${BASE_REQ}/${id}/papers`)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}
