import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatKes, formatNumber } from '@/lib/format'

// Accessible high-contrast palette for dark mode
const SOURCE_PALETTE = [
  '#22d3ee', // cyan
  '#34d399', // emerald
  '#38bdf8', // sky
  '#a78bfa', // violet
  '#fbbf24', // amber
  '#fb7185', // rose
  '#60a5fa', // blue
  '#4ade80', // green
]

function buildSourceColorMap(sources = []) {
  const colorMap = {}
  sources.forEach((source, index) => {
    colorMap[source] = SOURCE_PALETTE[index % SOURCE_PALETTE.length]
  })
  return colorMap
}

function formatAxisKes(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return ''
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`
  return `${num}`
}

function KpiCard({ title, value, helper }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{helper}</p>
      </CardContent>
    </Card>
  )
}

function CampaignTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0]?.payload
  if (!row) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-semibold">{row.utm_campaign || '(none)'}</p>
      <p className="mb-1.5 flex items-center gap-1.5 text-muted-foreground">
        <span
          className="inline-block size-2 rounded-full"
          style={{ backgroundColor: row.fill }}
        />
        <span>
          {row.utm_source} / {row.utm_medium}
        </span>
      </p>
      <div className="space-y-0.5 tabular-nums">
        <p>
          Revenue:{' '}
          <span className="font-medium text-foreground">
            {formatKes(row.total_revenue_kes)}
          </span>
        </p>
        <p>
          Successful orders:{' '}
          <span className="font-medium text-foreground">
            {formatNumber(row.successful_orders)}
          </span>
        </p>
        <p>
          AOV:{' '}
          <span className="font-medium text-foreground">
            {formatKes(row.aov_kes)}
          </span>
        </p>
      </div>
    </div>
  )
}

function OverviewTab({ summary, rows, sources, selectedSource }) {
  const colorMap = buildSourceColorMap(sources)

  // Track duplicate campaign names so two sources sharing "(none)" don't merge on the X-axis
  const campaignCounts = rows.reduce((acc, row) => {
    const name = row.utm_campaign || '(none)'
    acc[name] = (acc[name] || 0) + 1
    return acc
  }, {})

  // Copy before sorting so we don't mutate the original rows array
  const chartData = [...rows]
    .sort(
      (a, b) => Number(b.total_revenue_kes ?? 0) - Number(a.total_revenue_kes ?? 0),
    )
    .map((row) => {
      const campaign = row.utm_campaign || '(none)'
      const source = row.utm_source || 'direct'
      return {
        ...row,
        campaignLabel:
          campaignCounts[campaign] > 1 ? `${campaign} (${source})` : campaign,
        fill: colorMap[source] ?? '#94a3b8',
      }
    })

  // Unique sources currently visible in the chart (drives the compact legend below)
  const visibleSources = [...new Set(chartData.map((row) => row.utm_source))]

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Verified revenue"
          value={formatKes(summary.verified_revenue_kes)}
          helper="Verified M-PESA order records"
        />
        <KpiCard
          title="Sessions"
          value={formatNumber(summary.total_sessions)}
          helper="Six-month acquisition sessions"
        />
        <KpiCard
          title="Successful orders"
          value={formatNumber(summary.successful_orders)}
          helper="Receipt confirmed (result_code = 0)"
        />
        <KpiCard
          title="Average order value"
          value={formatKes(summary.aov_kes)}
          helper="Total revenue ÷ successful orders"
        />
      </div>

      {/* Campaign Revenue Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Verified revenue by campaign</CardTitle>
          <CardDescription>
            Total verified revenue (KES) sorted descending, colored by
            acquisition source
            {selectedSource !== 'All sources' ? ` — filtered to ${selectedSource}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
              No campaign revenue found for this source filter.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 16, left: 4, bottom: 32 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(255, 255, 255, 0.08)"
                    />
                    <XAxis
                      dataKey="campaignLabel"
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={68}
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      axisLine={{ stroke: 'rgba(255, 255, 255, 0.12)' }}
                      tickLine={false}
                    />
                    <YAxis
                      width={60}
                      tickFormatter={formatAxisKes}
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={CampaignTooltip}
                      cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                    />
                    <Bar
                      dataKey="total_revenue_kes"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={64}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Custom source color legend */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                {visibleSources.map((source) => (
                  <span key={source} className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block size-2.5 rounded-sm"
                      style={{ backgroundColor: colorMap[source] ?? '#94a3b8' }}
                    />
                    {source}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default OverviewTab