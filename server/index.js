import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { pool } from './db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const app = express()
const PORT = Number(process.env.PORT) || 5000
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: CLIENT_ORIGIN }))
app.use(express.json())

function getQueryString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function isValidIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

// Convert Postgres text numbers into real JavaScript numbers
function toNumber(value) {
  if (value === null || value === undefined) return 0
  return Number(value)
}

function toNullableNumber(value) {
  if (value === null || value === undefined) return null
  return Number(value)
}

// 1. Server check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'project2-api' })
})

// 2. Database check
app.get('/api/health/db', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT current_database() AS database, current_schema() AS schema, NOW() AS timestamp',
    )
    res.json({ status: 'ok', ...result.rows[0] })
  } catch (err) {
    console.error('DB check failed:', err.message)
    res.status(500).json({ status: 'error', error: err.message })
  }
})

// 3. Campaigns (real data from project2.mart_campaign_performance)
app.get('/api/campaigns', async (req, res) => {
  try {
    const source = getQueryString(req.query.source)
    const filterBySource = Boolean(source && source !== 'All sources')

    const sourcesResult = await pool.query(`
      SELECT DISTINCT utm_source
      FROM project2.mart_campaign_performance
      WHERE utm_source IS NOT NULL
      ORDER BY utm_source ASC
    `)
    const sources = sourcesResult.rows.map((row) => row.utm_source)

    const rowsResult = filterBySource
      ? await pool.query(
          `
          SELECT *
          FROM project2.mart_campaign_performance
          WHERE utm_source = $1
          ORDER BY total_revenue_kes DESC
          `,
          [source],
        )
      : await pool.query(`
          SELECT *
          FROM project2.mart_campaign_performance
          ORDER BY total_revenue_kes DESC
        `)

    const rows = rowsResult.rows.map((row) => ({
      utm_source: row.utm_source,
      utm_medium: row.utm_medium,
      utm_campaign: row.utm_campaign,
      total_sessions: toNumber(row.total_sessions),
      checkout_sessions: toNumber(row.checkout_sessions),
      payment_attempts: toNumber(row.payment_attempts),
      successful_orders: toNumber(row.successful_orders),
      total_revenue_kes: toNumber(row.total_revenue_kes),
      checkout_start_rate_pct: toNullableNumber(row.checkout_start_rate_pct),
      payment_success_rate_pct: toNullableNumber(row.payment_success_rate_pct),
      aov_kes: toNullableNumber(row.aov_kes),
    }))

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

    res.json({ sources, summary, rows })
  } catch (err) {
    console.error('Campaigns query failed:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// 4. Daily revenue (real data from project2.mart_daily_revenue)
app.get('/api/daily-revenue', async (req, res) => {
  const start = getQueryString(req.query.start)
  const end = getQueryString(req.query.end)

  if ((start && !isValidIsoDate(start)) || (end && !isValidIsoDate(end))) {
    return res.status(400).json({
      error: 'Use YYYY-MM-DD for start and end dates.',
    })
  }

  try {
    const conditions = []
    const values = []

    if (start) {
      values.push(start)
      conditions.push(`order_date >= $${values.length}::date`)
    }
    if (end) {
      values.push(end)
      conditions.push(`order_date <= $${values.length}::date`)
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const result = await pool.query(
      `
      SELECT
        TO_CHAR(order_date, 'YYYY-MM-DD') AS order_date,
        successful_orders,
        verified_revenue_kes,
        aov_kes
      FROM project2.mart_daily_revenue
      ${whereClause}
      ORDER BY order_date ASC
      `,
      values,
    )

    const rows = result.rows.map((row) => ({
      order_date: row.order_date,
      successful_orders: toNumber(row.successful_orders),
      verified_revenue_kes: toNumber(row.verified_revenue_kes),
      aov_kes: toNullableNumber(row.aov_kes),
    }))

    return res.json(rows)
  } catch (err) {
    console.error('Daily revenue query failed:', err.message)
    return res.status(500).json({ error: err.message })
  }
})

// 5. Order health (real data from project2.stg_orders)
app.get('/api/order-health', async (req, res) => {
  const start = getQueryString(req.query.start)
  const end = getQueryString(req.query.end)

  if ((start && !isValidIsoDate(start)) || (end && !isValidIsoDate(end))) {
    return res.status(400).json({
      error: 'Use YYYY-MM-DD for start and end dates.',
    })
  }

  try {
    const conditions = []
    const values = []

    if (start) {
      values.push(start)
      conditions.push(`order_date >= $${values.length}::date`)
    }
    if (end) {
      values.push(end)
      conditions.push(`order_date <= $${values.length}::date`)
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const result = await pool.query(
      `
      SELECT
        status,
        COUNT(*) AS order_count,
        COALESCE(SUM(amount), 0) AS order_value_kes
      FROM project2.stg_orders
      ${whereClause}
      GROUP BY status
      ORDER BY order_count DESC
      `,
      values,
    )

    const rows = result.rows.map((row) => ({
      status: row.status,
      order_count: toNumber(row.order_count),
      order_value_kes: toNumber(row.order_value_kes),
    }))

    return res.json(rows)
  } catch (err) {
    console.error('Order health query failed:', err.message)
    return res.status(500).json({ error: err.message })
  }
})

app.listen(PORT, () => {
  console.log(`Express API running on http://localhost:${PORT}`)
})