const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

async function fetchJson(path, params = {}, signal) {
  const url = new URL(`${API_BASE}${path}`)

  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value)
  })

  const response = await fetch(url, { signal })
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`)
  }

  return data
}

export function getCampaigns(source = '', signal) {
  const params = source && source !== 'All sources' ? { source } : {}
  return fetchJson('/api/campaigns', params, signal)
}

export function getDailyRevenue({ start = '', end = '' } = {}, signal) {
  return fetchJson('/api/daily-revenue', { start, end }, signal)
}

export function getOrderHealth({ start = '', end = '' } = {}, signal) {
  return fetchJson('/api/order-health', { start, end }, signal)
}