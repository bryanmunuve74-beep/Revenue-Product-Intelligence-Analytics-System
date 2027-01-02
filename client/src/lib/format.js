// Helper to safely convert values (handles null, undefined, and numeric strings from pg)
function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

// KES currency formatted via en-KE locale (e.g. 2591500 -> "Ksh 2,591,500")
export function formatKes(value) {
  const num = toFiniteNumber(value)
  if (num === null) return '—'

  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(num)
}

// Whole numbers: e.g. 10000 -> "10,000"
export function formatNumber(value) {
  const num = toFiniteNumber(value)
  if (num === null) return '—'

  return new Intl.NumberFormat('en-KE', {
    maximumFractionDigits: 0,
  }).format(num)
}

// Percentages: safely checks for null before calling .toFixed()
export function formatPercent(value, decimals = 1) {
  const num = toFiniteNumber(value)
  if (num === null) return '—'

  return `${num.toFixed(decimals)}%`
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

// "2026-12-26" (or ISO timestamp) -> "26 Dec" without Date() timezone shifting
export function formatShortDate(dateStr) {
  if (typeof dateStr !== 'string' || !dateStr.includes('-')) return '—'
  const datePart = dateStr.split('T')[0]
  const parts = datePart.split('-')
  if (parts.length !== 3) return dateStr

  const monthIndex = Number(parts[1]) - 1
  const day = Number(parts[2])
  const monthLabel = MONTHS[monthIndex]

  return monthLabel && Number.isFinite(day) && day > 0
    ? `${day} ${monthLabel}`
    : dateStr
}

// Formats a local Date object as "YYYY-MM-DD" (avoids UTC shift from .toISOString())
function toLocalIsoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Default Revenue Health window: 183 days before today through today
export function getDefaultDateRange(daysBack = 183) {
  const end = new Date()
  const start = new Date(end)
  start.setDate(end.getDate() - daysBack)

  return {
    start: toLocalIsoDate(start),
    end: toLocalIsoDate(end),
  }
}

const ACRONYM_MAP = {
  seo: 'SEO',
  sme: 'SME',
  cpc: 'CPC',
  cpm: 'CPM',
  ctr: 'CTR',
  roi: 'ROI',
  roas: 'ROAS',
  b2b: 'B2B',
  saas: 'SaaS',
  mpesa: 'M-Pesa',
  kes: 'KES',
  pos: 'POS',
  api: 'API',
  ui: 'UI',
  ux: 'UX',
  fb: 'FB',
  ig: 'IG',
  wa: 'WA',
}

function titleizeToken(word) {
  const lower = word.toLowerCase()
  if (ACRONYM_MAP[lower]) return ACRONYM_MAP[lower]
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

function isEmptyOrNone(value) {
  const lower = String(value ?? '').trim().toLowerCase()
  return !lower || lower === '(none)' || lower === 'none'
}

function titleizeSlug(value) {
  return String(value ?? '')
    .trim()
    .replace(/m-pesa/gi, 'mpesa')
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map(titleizeToken)
    .join(' ')
}

export function formatCampaignName(slug) {
  if (isEmptyOrNone(slug)) return 'Direct / Unattributed'
  return titleizeSlug(slug)
}

export function formatChannelTerm(value) {
  if (isEmptyOrNone(value)) return ''
  return titleizeSlug(value)
}

export function formatChannelLabel(source, medium) {
  const srcLabel = formatChannelTerm(source) || 'Direct'
  const medLabel = formatChannelTerm(medium)
  if (!medLabel || srcLabel.toLowerCase() === medLabel.toLowerCase()) {
    return srcLabel
  }
  return `${srcLabel} · ${medLabel}`
}