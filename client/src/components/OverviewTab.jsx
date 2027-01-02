import { useMemo } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import {
  Bar,
  BarChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  formatCampaignName,
  formatChannelLabel,
  formatChannelTerm,
  formatKes,
  formatNumber,
  formatPercent,
} from '@/lib/format'

const WARM_RAMP = [
  '#efe0cc',
  '#d9b991',
  '#b89066',
  '#8d6a49',
  '#634a35',
  '#403126',
]

function shortAxisLabel(label, maxLength = 12) {
  const cleaned = String(label ?? '').trim()
  if (cleaned === 'Direct / Unattributed') return 'Direct'
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 1).trim()}...`
    : cleaned
}

function CampaignTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  if (!row) return null

  return (
    <div className="rounded-2xl border border-border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-xl">
      <p className="font-semibold text-foreground">{row.displayName}</p>
      <p className="mb-2 flex items-center gap-1.5 text-muted-foreground">
        <span
          className="inline-block size-2 rounded-full"
          style={{ backgroundColor: row.fill }}
        />
        <span>{row.channelLabel}</span>
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
        <span className="text-muted-foreground">Revenue</span>
        <span className="text-right font-medium text-foreground">
          {formatKes(row.total_revenue_kes)}
        </span>
        <span className="text-muted-foreground">Paid orders</span>
        <span className="text-right font-medium text-foreground">
          {formatNumber(row.successful_orders)}
        </span>
        <span className="text-muted-foreground">AOV</span>
        <span className="text-right font-medium text-foreground">
          {formatKes(row.aov_kes)}
        </span>
      </div>
    </div>
  )
}

function RingTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload
  if (!item) return null

  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-popover px-3.5 py-1.5 text-xs text-popover-foreground shadow-xl">
      <span
        className="inline-block size-2.5 rounded-sm"
        style={{ backgroundColor: item.fill }}
      />
      <span className="text-muted-foreground">{item.name}</span>
      <span className="font-semibold text-foreground tabular-nums">
        {formatKes(item.value)}
      </span>
    </div>
  )
}

function ChannelTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload
  if (!item) return null

  return (
    <div className="rounded-2xl border border-border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-xl">
      <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-foreground">
        <span
          className="inline-block size-2.5 rounded-sm"
          style={{ backgroundColor: item.fill }}
        />
        <span>{item.label}</span>
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
        <span className="text-muted-foreground">Revenue</span>
        <span className="text-right font-medium text-foreground">
          {formatKes(item.revenue)}
        </span>
        <span className="text-muted-foreground">Share</span>
        <span className="text-right font-medium text-foreground">
          {formatPercent(item.sharePct)}
        </span>
        <span className="text-muted-foreground">Paid orders</span>
        <span className="text-right font-medium text-foreground">
          {formatNumber(item.orders)}
        </span>
      </div>
    </div>
  )
}

function OverviewTab({
  summary,
  rows,
  selectedSource,
  onSelectSource,
  onNavigateToFunnel,
  isLoading = false,
}) {
  const isFiltered = selectedSource !== 'All sources'

  // Top 6 campaigns for the vertical pill bar hero card
  const topCampaigns = useMemo(() => {
    const topSix = [...rows]
      .sort(
        (a, b) =>
          Number(b.total_revenue_kes ?? 0) - Number(a.total_revenue_kes ?? 0),
      )
      .slice(0, 6)

    const labelCounts = topSix.reduce((acc, row) => {
      const base = shortAxisLabel(formatCampaignName(row.utm_campaign), 11)
      acc[base] = (acc[base] || 0) + 1
      return acc
    }, {})

    return topSix.map((row, index) => {
      const displayName = formatCampaignName(row.utm_campaign)
      const channelLabel = formatChannelLabel(row.utm_source, row.utm_medium)
      const baseAxis = shortAxisLabel(displayName, 11)
      const srcTag = (formatChannelTerm(row.utm_source) || 'Dir').slice(0, 3)

      return {
        ...row,
        displayName,
        channelLabel,
        axisLabel:
          labelCounts[baseAxis] > 1 ? `${baseAxis} (${srcTag})` : baseAxis,
        revenue: Number(row.total_revenue_kes ?? 0),
        fill: WARM_RAMP[index % WARM_RAMP.length],
      }
    })
  }, [rows])

  // Group revenue by source (or pivot to medium when a single source is selected)
  const channelMix = useMemo(() => {
    const grouped = new Map()
    let total = 0

    rows.forEach((row) => {
      const rawKey = isFiltered
        ? row.utm_medium || '(none)'
        : row.utm_source || 'direct'
      const label = formatChannelTerm(rawKey) || 'Direct'
      const revenue = Number(row.total_revenue_kes ?? 0)
      const orders = Number(row.successful_orders ?? 0)
      total += revenue

      const prev = grouped.get(rawKey) ?? {
        rawKey,
        label,
        revenue: 0,
        orders: 0,
      }
      grouped.set(rawKey, {
        ...prev,
        revenue: prev.revenue + revenue,
        orders: prev.orders + orders,
      })
    })

    return [...grouped.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .map((item, index) => ({
        ...item,
        sharePct: total > 0 ? (item.revenue / total) * 100 : 0,
        fill: WARM_RAMP[index % WARM_RAMP.length],
      }))
  }, [rows, isFiltered])

  const totalRevenue = Number(summary.verified_revenue_kes ?? 0)
  const topCampaign = topCampaigns[0] ?? null
  const topChannel = channelMix[0] ?? null

  // Ring highlights top source overall, or top campaign when filtered to one source
  const ringData = useMemo(() => {
    if (totalRevenue <= 0) return []

    const leadItem = isFiltered ? topCampaign : topChannel
    if (!leadItem) return []

    const leadValue = Math.min(totalRevenue, Number(leadItem.revenue ?? 0))
    const leadLabel = isFiltered ? leadItem.displayName : leadItem.label
    const remaining = Math.max(0, totalRevenue - leadValue)

    const slices = [
      {
        name: leadLabel,
        value: leadValue,
        fill: '#efe0cc',
      },
    ]

    if (remaining > 0) {
      slices.push({
        name: isFiltered ? 'Other campaigns' : 'Other sources',
        value: remaining,
        fill: '#4c433b',
      })
    }

    return slices
  }, [totalRevenue, isFiltered, topCampaign, topChannel])

  const leadSharePct = useMemo(() => {
    if (!totalRevenue || !ringData[0]) return 0
    return (ringData[0].value / totalRevenue) * 100
  }, [totalRevenue, ringData])

  const horizontalHeight = Math.max(200, channelMix.length * 46 + 16)

  const handleBarClick = (entry) => {
    if (isFiltered || !onSelectSource) return
    const rawKey = entry?.payload?.rawKey ?? entry?.rawKey
    if (rawKey) {
      onSelectSource(rawKey)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Row: Hero Vertical Bar Card + Donut Ring Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Card 1: Top Campaigns Vertical Bar Hero */}
        <Card className="flex flex-col rounded-3xl border-border bg-card shadow-none lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl font-semibold tracking-tight">
              Top Campaigns
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Highest verified revenue across the last 6 months
              {isFiltered && (
                <>
                  {' '}
                  &middot; {formatChannelTerm(selectedSource) || selectedSource}
                </>
              )}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-2">
            {isLoading ? (
              <div className="h-[230px] w-full animate-pulse rounded-2xl bg-secondary" />
            ) : topCampaigns.length === 0 ? (
              <div className="flex h-[230px] items-center justify-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                No campaigns found for this source filter.
              </div>
            ) : (
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topCampaigns}
                    margin={{ top: 10, right: 6, left: 6, bottom: 0 }}
                    barCategoryGap="16%"
                  >
                    <XAxis
                      dataKey="axisLabel"
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      tick={{ fill: '#a09689', fontSize: 12 }}
                    />
                    <YAxis hide domain={[0, 'dataMax']} />
                    <Tooltip
                      content={<CampaignTooltip />}
                      cursor={{ fill: 'rgba(243, 237, 228, 0.04)', radius: 12 }}
                    />
                    <Bar
                      dataKey="revenue"
                      radius={[14, 14, 14, 14]}
                      maxBarSize={76}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="space-y-4">
              {/* Two Nested Metric Tiles */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-secondary p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Top Campaign
                  </p>
                  {isLoading ? (
                    <div className="mt-2 h-6 w-36 animate-pulse rounded bg-accent" />
                  ) : (
                    <>
                      <p className="mt-1 truncate text-base font-semibold text-foreground">
                        {topCampaign ? topCampaign.displayName : <>&mdash;</>}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {topCampaign ? formatKes(topCampaign.revenue) : 'No data'}
                      </p>
                    </>
                  )}
                </div>

                <div className="rounded-2xl bg-secondary p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {isFiltered ? 'Top Medium' : 'Top Source'}
                  </p>
                  {isLoading ? (
                    <div className="mt-2 h-6 w-28 animate-pulse rounded bg-accent" />
                  ) : (
                    <>
                      <p className="mt-1 truncate text-base font-semibold text-foreground">
                        {topChannel ? topChannel.label : <>&mdash;</>}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {topChannel
                          ? `${formatPercent(topChannel.sharePct)} of revenue`
                          : 'No data'}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Primary Pill Action Button */}
              <Button
                type="button"
                onClick={onNavigateToFunnel}
                className="h-11 w-full rounded-full bg-primary text-sm font-medium text-primary-foreground hover:bg-[#f3e4d0]"
              >
                View Full Funnel Report
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Verified Revenue Share Ring + Ledger */}
        <Card className="flex flex-col rounded-3xl border-border bg-card shadow-none lg:col-span-5">
          <CardHeader className="pb-1">
            <CardTitle className="text-xl font-semibold tracking-tight">
              Verified Revenue
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {isFiltered
                ? 'Top campaign share within selected source'
                : 'Leading acquisition source contribution'}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-2">
            {isLoading ? (
              <div className="mx-auto my-4 size-[228px] animate-pulse rounded-full bg-secondary" />
            ) : ringData.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                No verified revenue in this view.
              </div>
            ) : (
              <div className="relative mx-auto h-[240px] w-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={ringData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={106}
                      startAngle={90}
                      endAngle={-270}
                      stroke="none"
                      isAnimationActive={false}
                    />
                    <Tooltip
                      content={<RingTooltip />}
                      wrapperStyle={{ zIndex: 20 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-11 text-center">
                  <span className="whitespace-nowrap text-base font-semibold tracking-tight text-foreground tabular-nums sm:text-lg">
                    {formatKes(summary.verified_revenue_kes)}
                  </span>
                  <span className="mt-1 line-clamp-2 text-xs leading-tight text-muted-foreground tabular-nums">
                    {formatPercent(leadSharePct)} from {ringData[0]?.name}
                  </span>
                </div>
              </div>
            )}

            {/* 3 Hairline Ledger Rows */}
            <div className="divide-y divide-border border-t border-border">
              <div className="flex items-center justify-between py-3 text-sm">
                <span className="text-muted-foreground">
                  Average Order Value
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  {isLoading ? <>&mdash;</> : formatKes(summary.aov_kes)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3 text-sm">
                <span className="text-muted-foreground">Successful Orders</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {isLoading ? (
                    <>&mdash;</>
                  ) : (
                    formatNumber(summary.successful_orders)
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between py-3 text-sm">
                <span className="text-muted-foreground">Total Sessions</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {isLoading ? (
                    <>&mdash;</>
                  ) : (
                    formatNumber(summary.total_sessions)
                  )}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Acquisition Mix Horizontal Bar Card */}
      <Card className="rounded-3xl border-border bg-card shadow-none">
        <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-xl font-semibold tracking-tight">
              Acquisition Mix by {isFiltered ? 'Medium' : 'Source'}
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              {isFiltered
                ? `Medium breakdown inside ${formatChannelTerm(selectedSource) || selectedSource}`
                : 'Click any bar to filter the dashboard to that source'}
            </CardDescription>
          </div>
          {isFiltered && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onSelectSource?.('All sources')}
              className="rounded-full px-4 text-xs"
            >
              <RotateCcw className="mr-1.5 size-3.5" />
              All sources
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          {isLoading ? (
            <div className="h-[200px] w-full animate-pulse rounded-2xl bg-secondary" />
          ) : channelMix.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
              No acquisition channel data available.
            </div>
          ) : (
            <div style={{ height: horizontalHeight }} className="w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={channelMix}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  barCategoryGap="22%"
                >
                  <XAxis type="number" hide domain={[0, 'dataMax']} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={116}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#a09689', fontSize: 13 }}
                  />
                  <Tooltip
                    content={<ChannelTooltip />}
                    cursor={{ fill: 'rgba(243, 237, 228, 0.04)', radius: 10 }}
                  />
                  <Bar
                    dataKey="revenue"
                    radius={[10, 10, 10, 10]}
                    barSize={28}
                    cursor={isFiltered ? 'default' : 'pointer'}
                    onClick={handleBarClick}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Quiet Takeaway Footer */}
          <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="font-medium text-foreground tabular-nums">
              {topChannel
                ? `${topChannel.label} drives ${formatPercent(topChannel.sharePct)} of verified revenue`
                : 'No leading channel yet'}
            </span>
            <span className="text-xs text-muted-foreground">
              Full 6-month synthetic dataset
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default OverviewTab