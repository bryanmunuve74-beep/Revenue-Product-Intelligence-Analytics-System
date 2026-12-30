import {
  CartesianGrid,
  Line,
  LineChart,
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
import { formatKes, formatNumber, formatShortDate } from '@/lib/format'

const STATUS_BADGE_STYLES = {
  SUCCESS: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  PENDING: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  FAILED: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
}

function formatAxisKes(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return ''
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`
  return `${num}`
}

function DailyRevenueTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0]?.payload
  if (!row) return null

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-semibold">{formatShortDate(row.order_date)}</p>
      <p className="mb-1.5 text-muted-foreground">{row.order_date}</p>
      <div className="space-y-0.5 tabular-nums">
        <p>
          Verified revenue:{' '}
          <span className="font-medium text-foreground">
            {formatKes(row.verified_revenue_kes)}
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

function RevenueHealthTab({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onResetDates,
  dailyRevenue,
  orderHealth,
}) {
  const isInvalidRange = Boolean(startDate && endDate && startDate > endDate)

  // Copy before sorting; ISO "YYYY-MM-DD" strings sort chronologically with localeCompare
  const chartData = [...dailyRevenue].sort((a, b) =>
    String(a.order_date ?? '').localeCompare(String(b.order_date ?? '')),
  )

  return (
    <div className="space-y-6">
      {/* Date Range Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Date range filter</CardTitle>
          <CardDescription>
            Applies only to daily verified revenue and order-state counts below
            (default: last 183 days).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <label
                htmlFor="start-date"
                className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
              >
                Start date
              </label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="w-full sm:w-48 [color-scheme:dark]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="end-date"
                className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
              >
                End date
              </label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                className="w-full sm:w-48 [color-scheme:dark]"
              />
            </div>

            <Button variant="outline" onClick={onResetDates}>
              Reset to 183 days
            </Button>
          </div>

          {isInvalidRange && (
            <p className="text-xs text-amber-300">
              Start date is after end date — adjust the range to view verified
              purchases.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Daily Verified Revenue Line Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Daily verified revenue</CardTitle>
          <CardDescription>
            Verified M-PESA revenue (KES) by Africa/Nairobi order date
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
              No verified purchases found in the selected date range.
            </div>
          ) : (
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 12, right: 20, left: 4, bottom: 12 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(255, 255, 255, 0.08)"
                  />
                  <XAxis
                    dataKey="order_date"
                    tickFormatter={formatShortDate}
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
                  <Tooltip content={<DailyRevenueTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="verified_revenue_kes"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#22d3ee', strokeWidth: 0 }}
                    activeDot={{
                      r: 6,
                      fill: '#67e8f9',
                      stroke: '#0e7490',
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Lifecycle Health Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment lifecycle health</CardTitle>
          <CardDescription>
            Order counts and gross value grouped by status from
            project2.stg_orders
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>status</TableHead>
                <TableHead className="text-right">order_count</TableHead>
                <TableHead className="text-right">order_value_kes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orderHealth.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="h-20 text-center text-muted-foreground"
                  >
                    No orders found for the selected date range.
                  </TableCell>
                </TableRow>
              ) : (
                orderHealth.map((row) => (
                  <TableRow key={row.status}>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          STATUS_BADGE_STYLES[row.status] ??
                          'border-border bg-muted text-muted-foreground'
                        }
                      >
                        {row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(row.order_count)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatKes(row.order_value_kes)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <p className="text-xs text-muted-foreground">
            PENDING means no terminal outcome is recorded; it is not
            automatically counted as a failure.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export default RevenueHealthTab