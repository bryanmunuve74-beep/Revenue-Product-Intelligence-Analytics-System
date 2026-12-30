// Matches project2.mart_campaign_performance columns exactly
// Totals: 10,000 sessions | 904 payment_attempts | 700 successful_orders | KES 2,591,500
export const MOCK_CAMPAIGN_ROWS = [
  {
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'sme_search_ke',
    total_sessions: 2800,
    checkout_sessions: 644,
    payment_attempts: 260,
    successful_orders: 208,
    total_revenue_kes: 728000,
    checkout_start_rate_pct: 23.0,
    payment_success_rate_pct: 80.0,
    aov_kes: 3500,
  },
  {
    utm_source: 'direct',
    utm_medium: '(none)',
    utm_campaign: '(none)',
    total_sessions: 1900,
    checkout_sessions: 418,
    payment_attempts: 185,
    successful_orders: 148,
    total_revenue_kes: 592000,
    checkout_start_rate_pct: 22.0,
    payment_success_rate_pct: 80.0,
    aov_kes: 4000,
  },
  {
    utm_source: 'email',
    utm_medium: 'newsletter',
    utm_campaign: 'trial_onboarding',
    total_sessions: 1300,
    checkout_sessions: 312,
    payment_attempts: 130,
    successful_orders: 104,
    total_revenue_kes: 468000,
    checkout_start_rate_pct: 24.0,
    payment_success_rate_pct: 80.0,
    aov_kes: 4500,
  },
  {
    utm_source: 'meta',
    utm_medium: 'paid_social',
    utm_campaign: 'launch_retargeting',
    total_sessions: 2200,
    checkout_sessions: 440,
    payment_attempts: 190,
    successful_orders: 142,
    total_revenue_kes: 426000,
    checkout_start_rate_pct: 20.0,
    payment_success_rate_pct: 74.7,
    aov_kes: 3000,
  },
  {
    utm_source: 'linkedin',
    utm_medium: 'organic',
    utm_campaign: 'founder_posts',
    total_sessions: 800,
    checkout_sessions: 120,
    payment_attempts: 70,
    successful_orders: 53,
    total_revenue_kes: 265000,
    checkout_start_rate_pct: 15.0,
    payment_success_rate_pct: 75.7,
    aov_kes: 5000,
  },
  {
    utm_source: 'meta',
    utm_medium: 'paid_social',
    utm_campaign: 'sme_awareness_q4',
    total_sessions: 1000,
    checkout_sessions: 150,
    payment_attempts: 69,
    successful_orders: 45,
    total_revenue_kes: 112500,
    checkout_start_rate_pct: 15.0,
    payment_success_rate_pct: 65.2,
    aov_kes: 2500,
  },
]

// Matches project2.mart_daily_revenue columns exactly (Africa/Nairobi dates)
export const MOCK_DAILY_REVENUE = [
  { order_date: '2026-07-04', successful_orders: 42, verified_revenue_kes: 147000, aov_kes: 3500 },
  { order_date: '2026-07-19', successful_orders: 51, verified_revenue_kes: 183600, aov_kes: 3600 },
  { order_date: '2026-08-03', successful_orders: 48, verified_revenue_kes: 172800, aov_kes: 3600 },
  { order_date: '2026-08-18', successful_orders: 60, verified_revenue_kes: 222000, aov_kes: 3700 },
  { order_date: '2026-09-02', successful_orders: 55, verified_revenue_kes: 203500, aov_kes: 3700 },
  { order_date: '2026-09-17', successful_orders: 64, verified_revenue_kes: 243200, aov_kes: 3800 },
  { order_date: '2026-10-01', successful_orders: 58, verified_revenue_kes: 208800, aov_kes: 3600 },
  { order_date: '2026-10-16', successful_orders: 67, verified_revenue_kes: 254600, aov_kes: 3800 },
  { order_date: '2026-11-01', successful_orders: 62, verified_revenue_kes: 235600, aov_kes: 3800 },
  { order_date: '2026-11-18', successful_orders: 71, verified_revenue_kes: 262700, aov_kes: 3700 },
  { order_date: '2026-12-06', successful_orders: 59, verified_revenue_kes: 218300, aov_kes: 3700 },
  { order_date: '2026-12-22', successful_orders: 63, verified_revenue_kes: 239400, aov_kes: 3800 },
]

// Matches project2.stg_orders grouped by status (total = 904 orders)
export const MOCK_ORDER_HEALTH = [
  { status: 'SUCCESS', order_count: 700, order_value_kes: 2591500 },
  { status: 'FAILED', order_count: 158, order_value_kes: 537200 },
  { status: 'PENDING', order_count: 46, order_value_kes: 161000 },
]

// Mirrors GET /api/campaigns?source=
export function getMockCampaignResponse(source = '') {
  const sources = [...new Set(MOCK_CAMPAIGN_ROWS.map((row) => row.utm_source))].sort()

  const rows =
    !source || source === 'All sources'
      ? MOCK_CAMPAIGN_ROWS
      : MOCK_CAMPAIGN_ROWS.filter((row) => row.utm_source === source)

  const totals = rows.reduce(
    (acc, row) => ({
      verified_revenue_kes: acc.verified_revenue_kes + row.total_revenue_kes,
      total_sessions: acc.total_sessions + row.total_sessions,
      checkout_sessions: acc.checkout_sessions + row.checkout_sessions,
      payment_attempts: acc.payment_attempts + row.payment_attempts,
      successful_orders: acc.successful_orders + row.successful_orders,
    }),
    {
      verified_revenue_kes: 0,
      total_sessions: 0,
      checkout_sessions: 0,
      payment_attempts: 0,
      successful_orders: 0,
    },
  )

  // Always recompute ratios from summed counts (never average row percentages)
  const summary = {
    ...totals,
    aov_kes:
      totals.successful_orders > 0
        ? totals.verified_revenue_kes / totals.successful_orders
        : null,
    checkout_start_rate_pct:
      totals.total_sessions > 0
        ? (totals.checkout_sessions / totals.total_sessions) * 100
        : null,
    payment_success_rate_pct:
      totals.payment_attempts > 0
        ? (totals.successful_orders / totals.payment_attempts) * 100
        : null,
  }

  return { sources, summary, rows }
}

// Mirrors GET /api/daily-revenue?start=&end=
export function getMockDailyRevenue(start = '', end = '') {
  return MOCK_DAILY_REVENUE.filter((row) => {
    if (start && row.order_date < start) return false
    if (end && row.order_date > end) return false
    return true
  })
}

// Mirrors GET /api/order-health?start=&end=
// (In Phase 3, Express will filter project2.stg_orders by date in SQL)
export function getMockOrderHealth() {
  return MOCK_ORDER_HEALTH
}