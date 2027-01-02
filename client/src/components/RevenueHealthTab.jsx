import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  formatKes,
  formatNumber,
  formatPercent,
  formatShortDate,
} from '@/lib/format'

const STATUS_STYLES = {
  SUCCESS: {
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    bar: 'bg-emerald-400',
  },
  PENDING: {
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    bar: 'bg-amber-400',
  },
  FAILED: {
    badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    bar: 'bg-rose-400',
  },
}

function formatAxisKes(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return ''
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`
  return `${num}`
}

function SummaryCard({ title, value, helper, isLoading }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        {isLoading ? (
          <div className="mt-1 h-8 w-24 animate-pulse rounded-md bg-muted" />
        ) : (
          <CardTitle className="text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </CardTitle>
        )}
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{helper}</p>
      </CardContent>
    </Card>
  )
}

function DailyRevenueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  if (!row) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2.5 text-xs text-popover-foreground shadow-lg">
      <p className="font-semibold">{formatShortDate(row.order_date)}</p>
      <p className="mb-2 text-muted-foreground">{row.order_date}</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
        <span className="text-muted-foreground">Revenue</span>
        <span className="text-right font-medium text-foreground">
          {formatKes(row.verified_revenue_kes)}
        </span>
        <span className="text-muted-foreground">Orders</span>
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

function RevenueHealthTab({
  startDate,
  endDate,
  isInvalidRange,
  onStartDateChange,
  onEndDateChange,
  onApplyPreset,
  dailyRevenue,
  orderHealth,
  isLoading = false,
}) {
  const chartData = useMemo(
    () =>
      [...dailyRevenue].sort((a, b) =>
        String(a.order_date ?? '').localeCompare(String(b.order_date ?? '')),
      ),
    [dailyRevenue],
  )

  const metrics = useMemo(() => {
    const periodRevenue = dailyRevenue.reduce(
      (sum, row) => sum + Number(row.verified_revenue_kes ?? 0),
      0,
    )
    const verifiedOrders = dailyRevenue.reduce(
      (sum, row) => sum + Number(row.successful_orders ?? 0),
      0,
    )
    const totalOrders = orderHealth.reduce(
      (sum, row) => sum + Number(row.order_count ?? 0),
      0,
    )
    const successRow = orderHealth.find((row) => row.status === 'SUCCESS')
    const pendingRow = orderHealth.find((row) => row.status === 'PENDING')

    const successRate =
      totalOrders > 0
        ? (Number(successRow?.order_count ?? 0) / totalOrders) * 100
        : null

    return {
      periodRevenue,
      verifiedOrders,
      totalOrders,
      successRate,
      pendingValue: Number(pendingRow?.order_value_kes ?? 0),
      pendingCount: Number(pendingRow?.order_count ?? 0),
    }
  }, [dailyRevenue, orderHealth])

  return (
    <div className="space-y-6">
      {/* Compact Inline Date Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="start-date"
            aria-label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="h-9 w-40"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            id="end-date"
            aria-label="End date"
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="h-9 w-40"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {[30, 90, 183].map((days) => (
            <Button
              key={days}
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs"
              onClick={() => onApplyPreset(days)}
            >
              {days === 183 ? '6m' : `${days}d`}
            </Button>
          ))}
        </div>
      </div>

      {isInvalidRange && (
        <p className="text-xs text-amber-300">
          Start date is after end date — adjust the range to load period data.
        </p>
      )}

      {/* Period KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Period revenue"
          value={formatKes(metrics.periodRevenue)}
          helper="Verified purchases in range"
          isLoading={isLoading}
        />
        <SummaryCard
          title="Verified orders"
          value={formatNumber(metrics.verifiedOrders)}
          helper={`Out of ${formatNumber(metrics.totalOrders)} total orders`}
          isLoading={isLoading}
        />
        <SummaryCard
          title="Order success rate"
          value={formatPercent(metrics.successRate)}
          helper="SUCCESS ÷ all recorded orders"
          isLoading={isLoading}
        />
        <SummaryCard
          title="Pending value"
          value={formatKes(metrics.pendingValue)}
          helper={`${formatNumber(metrics.pendingCount)} orders awaiting outcome`}
          isLoading={isLoading}
        />
      </div>

      {/* Daily Verified Revenue Area Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Daily verified revenue</CardTitle>
          <CardDescription>
            Confirmed M-PESA revenue (KES) by Africa/Nairobi date
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-[320px] w-full animate-pulse rounded-lg bg-muted" />
          ) : chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
              No verified purchases found in the selected date range.
            </div>
          ) : (
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
                >
                  <defs>
                    <linearGradient
                      id="dailyRevenueFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(255, 255, 255, 0.06)"
                  />
                  <XAxis
                    dataKey="order_date"
                    tickFormatter={formatShortDate}
                    minTickGap={32}
                    tick={{ fill: '#8fa3b0', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }}
                    tickLine={false}
                  />
                  <YAxis
                    width={58}
                    tickFormatter={formatAxisKes}
                    tick={{ fill: '#8fa3b0', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<DailyRevenueTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="verified_revenue_kes"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    fill="url(#dailyRevenueFill)"
                    dot={false}
                    activeDot={{
                      r: 5,
                      fill: '#67e8f9',
                      stroke: '#0e7490',
                      strokeWidth: 2,
                    }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Lifecycle Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment lifecycle health</CardTitle>
          <CardDescription>
            Order counts and gross value grouped by status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="hidden w-48 sm:table-cell">
                    Share
                  </TableHead>
                  <TableHead className="text-right">Gross value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderHealth.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-20 text-center text-muted-foreground"
                    >
                      No orders found for the selected date range.
                    </TableCell>
                  </TableRow>
                ) : (
                  orderHealth.map((row) => {
                    const count = Number(row.order_count ?? 0)
                    const share =
                      metrics.totalOrders > 0
                        ? (count / metrics.totalOrders) * 100
                        : 0
                    const style = STATUS_STYLES[row.status] ?? {
                      badge: 'border-border bg-muted text-muted-foreground',
                      bar: 'bg-muted-foreground',
                    }

                    return (
                      <TableRow key={row.status}>
                        <TableCell>
                          <Badge variant="outline" className={style.badge}>
                            {row.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(count)}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                              <div
                                className={`h-full rounded-full ${style.bar}`}
                                style={{ width: `${share}%` }}
                              />
                            </div>
                            <span className="w-11 text-right text-xs text-muted-foreground tabular-nums">
                              {formatPercent(share)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatKes(row.order_value_kes)}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <p className="text-xs text-muted-foreground">
            PENDING indicates no terminal callback outcome has been recorded
            yet; it is not automatically counted as a failure.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export default RevenueHealthTab