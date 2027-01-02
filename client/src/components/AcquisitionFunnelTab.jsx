import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatCampaignName,
  formatChannelTerm,
  formatKes,
  formatNumber,
  formatPercent,
} from '@/lib/format'

const FUNNEL_BAR_COLORS = [
  '#efe0cc',
  '#d9b991',
  '#b89066',
  '#8d6a49',
]

const CHANNEL_BADGE_STYLES = {
  'Paid Social': 'bg-[#d9b991]/15 text-[#e6cca9]',
  Organic: 'bg-[#9fbf9f]/15 text-[#b5d0b5]',
  'Paid Search': 'bg-[#b89066]/20 text-[#dfc09a]',
  Direct: 'bg-[#a09689]/15 text-[#c8beb0]',
  Email: 'bg-[#d9a86c]/15 text-[#e4bd8b]',
  Referral: 'bg-[#8d6a49]/25 text-[#d9b991]',
}

function getChannelCategory(source, medium) {
  const src = String(source ?? '').trim().toLowerCase()
  const med = String(medium ?? '').trim().toLowerCase()

  if (med === 'paid_social') return 'Paid Social'
  if (med === 'organic' || med === 'organic_search') return 'Organic'
  if (med === 'cpc' || med === 'ppc' || med === 'paid_search') {
    return 'Paid Search'
  }
  if (med === 'email' || src === 'newsletter') return 'Email'
  if (med === 'referral' || src.includes('referral') || src.includes('partner')) {
    return 'Referral'
  }
  if (!med || med === '(none)' || med === 'none') {
    if (!src || src === 'direct' || src === '(none)' || src === 'none') {
      return 'Direct'
    }
    return formatChannelTerm(source)
  }
  return formatChannelTerm(medium)
}

function getConversionTone(ratePct) {
  const num = Number(ratePct)
  if (!Number.isFinite(num)) {
    return {
      bar: 'bg-[#a09689]',
      badge: 'bg-secondary text-muted-foreground',
    }
  }
  if (num >= 70) {
    return {
      bar: 'bg-[#9fbf9f]',
      badge: 'bg-[#9fbf9f]/15 text-[#b5d0b5]',
    }
  }
  if (num >= 55) {
    return {
      bar: 'bg-[#d9b991]',
      badge: 'bg-[#d9b991]/15 text-[#e6cca9]',
    }
  }
  return {
    bar: 'bg-[#cf8074]',
    badge: 'bg-[#cf8074]/15 text-[#dfa096]',
  }
}

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown className="size-3 opacity-40" />
  return dir === 'asc' ? (
    <ArrowUp className="size-3 text-primary" />
  ) : (
    <ArrowDown className="size-3 text-primary" />
  )
}

function SummaryTile({ label, value, helper, isLoading }) {
  return (
    <div className="rounded-2xl border border-border bg-secondary/75 p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {isLoading ? (
        <div className="mt-2 h-7 w-24 animate-pulse rounded-md bg-accent" />
      ) : (
        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {value}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
        {helper}
      </p>
    </div>
  )
}

function AcquisitionFunnelTab({
  summary,
  rows,
  selectedSource,
  isLoading = false,
}) {
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('All')
  const [sortConfig, setSortConfig] = useState({
    key: 'total_sessions',
    dir: 'desc',
  })

  const toggleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc',
    }))
  }

  const stages = useMemo(() => {
    const sessions = Number(summary.total_sessions ?? 0)
    const checkouts = Number(summary.checkout_sessions ?? 0)
    const attempts = Number(summary.payment_attempts ?? 0)
    const orders = Number(summary.successful_orders ?? 0)
    const pct = (num, den) => (den > 0 ? (num / den) * 100 : null)

    return [
      {
        label: 'Sessions',
        value: sessions,
        stepLabel: 'Baseline traffic',
      },
      {
        label: 'Checkout sessions',
        value: checkouts,
        stepLabel: `${formatPercent(summary.checkout_start_rate_pct)} of sessions`,
      },
      {
        label: 'Payment attempts',
        value: attempts,
        stepLabel: `${formatPercent(pct(attempts, checkouts))} of checkouts`,
      },
      {
        label: 'Successful orders',
        value: orders,
        stepLabel: `${formatPercent(summary.payment_success_rate_pct)} of attempts`,
      },
    ]
  }, [summary])

  const maxStageValue = Math.max(1, ...stages.map((s) => s.value))

  const enrichedRows = useMemo(
    () =>
      rows.map((row) => {
        const sourceRaw = row.utm_source || 'direct'
        const mediumRaw = row.utm_medium || '(none)'
        const category = getChannelCategory(sourceRaw, mediumRaw)

        return {
          ...row,
          displayName: formatCampaignName(row.utm_campaign),
          channelCategory: category,
          rawUtmLine: `${sourceRaw} / ${mediumRaw}`,
        }
      }),
    [rows],
  )

  const channelCategories = useMemo(() => {
    const preferredOrder = [
      'Paid Social',
      'Organic',
      'Paid Search',
      'Direct',
      'Email',
      'Referral',
    ]
    const seen = [...new Set(enrichedRows.map((row) => row.channelCategory))]
    seen.sort((a, b) => {
      const ia = preferredOrder.indexOf(a)
      const ib = preferredOrder.indexOf(b)
      if (ia === -1 && ib === -1) return a.localeCompare(b)
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
    return ['All', ...seen]
  }, [enrichedRows])

  const activeCategory = channelCategories.includes(channelFilter)
    ? channelFilter
    : 'All'

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()

    return enrichedRows.filter((row) => {
      if (activeCategory !== 'All' && row.channelCategory !== activeCategory) {
        return false
      }
      if (!q) return true
      return [
        row.displayName,
        row.channelCategory,
        row.rawUtmLine,
        row.utm_campaign,
        row.utm_source,
        row.utm_medium,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [enrichedRows, activeCategory, search])

  const visibleRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      const av = Number(a[sortConfig.key])
      const bv = Number(b[sortConfig.key])
      const aSafe = Number.isFinite(av) ? av : -Infinity
      const bSafe = Number.isFinite(bv) ? bv : -Infinity
      return sortConfig.dir === 'asc' ? aSafe - bSafe : bSafe - aSafe
    })
  }, [filteredRows, sortConfig])

  const maxSessions = useMemo(
    () =>
      Math.max(
        1,
        ...visibleRows.map((row) => Number(row.total_sessions ?? 0)),
      ),
    [visibleRows],
  )

  const tableTotals = useMemo(() => {
    const sessions = visibleRows.reduce(
      (sum, row) => sum + Number(row.total_sessions ?? 0),
      0,
    )
    const checkouts = visibleRows.reduce(
      (sum, row) => sum + Number(row.checkout_sessions ?? 0),
      0,
    )
    const attempts = visibleRows.reduce(
      (sum, row) => sum + Number(row.payment_attempts ?? 0),
      0,
    )
    const orders = visibleRows.reduce(
      (sum, row) => sum + Number(row.successful_orders ?? 0),
      0,
    )
    const revenue = visibleRows.reduce(
      (sum, row) => sum + Number(row.total_revenue_kes ?? 0),
      0,
    )

    return {
      sessions,
      checkouts,
      attempts,
      orders,
      revenue,
      checkoutRatePct: sessions > 0 ? (checkouts / sessions) * 100 : null,
      checkoutToPaidPct: checkouts > 0 ? (orders / checkouts) * 100 : null,
      paymentSuccessPct: attempts > 0 ? (orders / attempts) * 100 : null,
      aovKes: orders > 0 ? revenue / orders : null,
    }
  }, [visibleRows])

  const sortableHeaders = [
    { key: 'total_sessions', label: 'Sessions' },
    { key: 'checkout_sessions', label: 'Checkout' },
    { key: 'payment_attempts', label: 'Attempts' },
    { key: 'successful_orders', label: 'Paid Orders' },
    { key: 'payment_success_rate_pct', label: 'Conversion' },
    { key: 'total_revenue_kes', label: 'Revenue' },
  ]

  const isFiltered = selectedSource !== 'All sources'

  return (
    <div className="space-y-6">
      {/* Card 1: Acquisition-to-payment funnel (warm thick pill-bar style) */}
      <Card className="rounded-3xl border-border bg-card shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl font-semibold tracking-tight">
            Acquisition-to-payment funnel
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Six-month counts
            {isFiltered && (
              <>
                {' '}
                &middot; {formatChannelTerm(selectedSource) || selectedSource}
              </>
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-3">
          {isLoading ? (
            <div className="space-y-3.5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-8 w-full animate-pulse rounded-[10px] bg-secondary"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              {stages.map((stage, index) => {
                const rawWidth = (stage.value / maxStageValue) * 100
                const barWidth =
                  stage.value > 0 ? Math.min(100, Math.max(rawWidth, 3)) : 0

                return (
                  <div
                    key={stage.label}
                    className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="flex items-center justify-between gap-2 sm:w-36 sm:shrink-0 sm:justify-end">
                      <span className="text-[13px] text-muted-foreground">
                        {stage.label}
                      </span>
                      <span className="font-semibold text-foreground tabular-nums sm:hidden">
                        {formatNumber(stage.value)}
                      </span>
                    </div>

                    <div className="h-7 flex-1 overflow-hidden rounded-[10px] bg-secondary/55">
                      <div
                        className="h-full rounded-[10px] transition-all duration-300"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: FUNNEL_BAR_COLORS[index],
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 tabular-nums sm:w-[210px] sm:shrink-0 sm:justify-end">
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] text-muted-foreground">
                        {stage.stepLabel}
                      </span>
                      <span className="hidden min-w-[3.75rem] text-right text-sm font-semibold text-foreground sm:inline">
                        {formatNumber(stage.value)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl">
              Web sessions track browsing and checkout, while payment attempts
              and successful orders come from M-Pesa transaction records. Bars
              are scaled to the largest stage rather than strict 1:1 user
              tracking.
            </p>
            {!isLoading && (
              <span className="shrink-0 font-medium text-foreground tabular-nums">
                Checkout {formatPercent(summary.checkout_start_rate_pct)}{' '}
                &middot; Paid {formatPercent(summary.payment_success_rate_pct)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Campaign funnel breakdown */}
      <Card className="rounded-3xl border-border bg-card shadow-none">
        <CardHeader className="gap-4 pb-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle className="text-xl font-semibold tracking-tight">
                Campaign funnel breakdown
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                {isLoading
                  ? 'Loading campaigns...'
                  : `${visibleRows.length} ${
                      visibleRows.length === 1 ? 'campaign' : 'campaigns'
                    } - click a metric header to sort`}
              </CardDescription>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {channelCategories.length > 2 && (
                <div className="flex flex-wrap items-center gap-1 rounded-full bg-secondary p-1">
                  {channelCategories.map((category) => {
                    const isActive = activeCategory === category
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setChannelFilter(category)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-card text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {category}
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute top-2.5 left-3.5 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter campaign or source..."
                  className="h-9 rounded-full border-transparent bg-secondary pl-10 text-sm placeholder:text-muted-foreground focus-visible:border-ring"
                />
              </div>
            </div>
          </div>

          {/* 4 Summary KPI Tiles */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryTile
              label="Total Sessions"
              value={formatNumber(tableTotals.sessions)}
              helper={
                activeCategory === 'All'
                  ? 'Across visible campaigns'
                  : `Filtered to ${activeCategory}`
              }
              isLoading={isLoading}
            />
            <SummaryTile
              label="Total Checkout"
              value={formatNumber(tableTotals.checkouts)}
              helper={`${formatPercent(tableTotals.checkoutRatePct)} of sessions`}
              isLoading={isLoading}
            />
            <SummaryTile
              label="Paid Orders"
              value={formatNumber(tableTotals.orders)}
              helper={`Checkout-to-paid: ${formatPercent(tableTotals.checkoutToPaidPct)}`}
              isLoading={isLoading}
            />
            <SummaryTile
              label="Total Revenue"
              value={formatKes(tableTotals.revenue)}
              helper={`Avg order value: ${formatKes(tableTotals.aovKes)}`}
              isLoading={isLoading}
            />
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="min-w-[260px] pb-3 text-xs font-medium text-muted-foreground">
                    Campaign
                  </TableHead>
                  {sortableHeaders.map((col) => (
                    <TableHead
                      key={col.key}
                      className="pb-3 text-right text-xs font-medium text-muted-foreground"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="ml-auto inline-flex items-center gap-1 whitespace-nowrap transition-colors hover:text-foreground"
                      >
                        {col.label}
                        <SortIcon
                          active={sortConfig.key === col.key}
                          dir={sortConfig.dir}
                        />
                      </button>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  [1, 2, 3, 4, 5].map((n) => (
                    <TableRow
                      key={n}
                      className="border-border hover:bg-transparent"
                    >
                      <TableCell colSpan={7} className="py-3.5">
                        <div className="h-9 w-full animate-pulse rounded-xl bg-secondary" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : visibleRows.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={7}
                      className="h-24 text-center text-sm text-muted-foreground"
                    >
                      No campaigns match your current filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {visibleRows.map((row) => {
                      const sessions = Number(row.total_sessions ?? 0)
                      const sessionBarPct =
                        sessions > 0
                          ? Math.max(4, (sessions / maxSessions) * 100)
                          : 0
                      const conversionNum = Number(row.payment_success_rate_pct)
                      const convBarPct = Number.isFinite(conversionNum)
                        ? Math.min(100, Math.max(4, conversionNum))
                        : 0
                      const convTone = getConversionTone(
                        row.payment_success_rate_pct,
                      )
                      const badgeClass =
                        CHANNEL_BADGE_STYLES[row.channelCategory] ??
                        'bg-secondary text-muted-foreground'

                      return (
                        <TableRow
                          key={`${row.utm_source}-${row.utm_medium}-${row.utm_campaign}`}
                          className="border-border transition-colors hover:bg-secondary/60"
                        >
                          <TableCell className="py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-foreground">
                                {row.displayName}
                              </span>
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ${badgeClass}`}
                              >
                                {row.channelCategory}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {row.rawUtmLine}
                            </div>
                          </TableCell>

                          <TableCell className="py-3.5 text-right tabular-nums">
                            <div className="flex items-center justify-end gap-2.5">
                              <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-secondary lg:block">
                                <div
                                  className="h-full rounded-full bg-[#b89066]"
                                  style={{ width: `${sessionBarPct}%` }}
                                />
                              </div>
                              <span className="min-w-[3.25rem] font-medium text-foreground">
                                {formatNumber(row.total_sessions)}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell className="py-3.5 text-right tabular-nums">
                            <div className="font-medium text-foreground">
                              {formatNumber(row.checkout_sessions)}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {formatPercent(row.checkout_start_rate_pct)}
                            </div>
                          </TableCell>

                          <TableCell className="py-3.5 text-right font-medium text-foreground tabular-nums">
                            {formatNumber(row.payment_attempts)}
                          </TableCell>

                          <TableCell className="py-3.5 text-right font-medium text-foreground tabular-nums">
                            {formatNumber(row.successful_orders)}
                          </TableCell>

                          <TableCell className="py-3.5 text-right tabular-nums">
                            <div className="flex items-center justify-end gap-2.5">
                              <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-secondary md:block">
                                <div
                                  className={`h-full rounded-full ${convTone.bar}`}
                                  style={{ width: `${convBarPct}%` }}
                                />
                              </div>
                              <span
                                className={`inline-flex min-w-[3.4rem] items-center justify-center rounded-md px-2 py-0.5 text-xs font-medium ${convTone.badge}`}
                              >
                                {formatPercent(row.payment_success_rate_pct)}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell
                            className="py-3.5 text-right font-semibold text-foreground tabular-nums"
                            title={`AOV: ${formatKes(row.aov_kes)}`}
                          >
                            {formatKes(row.total_revenue_kes)}
                          </TableCell>
                        </TableRow>
                      )
                    })}

                    {/* Summary Footer Row */}
                    <TableRow className="border-t border-border bg-secondary/50 font-semibold hover:bg-secondary/50">
                      <TableCell className="py-3.5 text-foreground">
                        Total / Average
                      </TableCell>
                      <TableCell className="py-3.5 text-right text-foreground tabular-nums">
                        {formatNumber(tableTotals.sessions)}
                      </TableCell>
                      <TableCell className="py-3.5 text-right text-foreground tabular-nums">
                        {formatNumber(tableTotals.checkouts)}{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({formatPercent(tableTotals.checkoutRatePct)})
                        </span>
                      </TableCell>
                      <TableCell className="py-3.5 text-right text-foreground tabular-nums">
                        {formatNumber(tableTotals.attempts)}
                      </TableCell>
                      <TableCell className="py-3.5 text-right text-foreground tabular-nums">
                        {formatNumber(tableTotals.orders)}
                      </TableCell>
                      <TableCell className="py-3.5 text-right text-foreground tabular-nums">
                        {formatPercent(tableTotals.paymentSuccessPct)}
                      </TableCell>
                      <TableCell
                        className="py-3.5 text-right text-foreground tabular-nums"
                        title={`AOV: ${formatKes(tableTotals.aovKes)}`}
                      >
                        {formatKes(tableTotals.revenue)}
                      </TableCell>
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AcquisitionFunnelTab