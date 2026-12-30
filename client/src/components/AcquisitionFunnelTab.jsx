import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatKes, formatNumber, formatPercent } from '@/lib/format'

const STAGE_COLORS = [
  'bg-cyan-400',
  'bg-sky-400',
  'bg-violet-400',
  'bg-emerald-400',
]

function RateCard({ title, value, helper }) {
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

function AcquisitionFunnelTab({ summary, rows, selectedSource }) {
  const stages = [
    {
      label: 'Sessions',
      value: summary.total_sessions,
      detail: 'All recorded acquisition sessions',
    },
    {
      label: 'Checkout sessions',
      value: summary.checkout_sessions,
      detail: `${formatPercent(summary.checkout_start_rate_pct)} of sessions`,
    },
    {
      label: 'Payment attempts',
      value: summary.payment_attempts,
      detail: 'Initiated M-PESA STK requests',
    },
    {
      label: 'Successful orders',
      value: summary.successful_orders,
      detail: `${formatPercent(summary.payment_success_rate_pct)} of payment attempts`,
    },
  ]

  const maxStageValue = Math.max(
    1,
    ...stages.map((stage) => Number(stage.value ?? 0)),
  )

  // Copy before sorting so we never mutate the original rows prop
  const sortedRows = [...rows].sort(
    (a, b) => Number(b.total_sessions ?? 0) - Number(a.total_sessions ?? 0),
  )

  return (
    <div className="space-y-6">
      {/* 2 Rate KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <RateCard
          title="Checkout-start rate"
          value={formatPercent(summary.checkout_start_rate_pct)}
          helper="Checkout sessions ÷ total sessions"
        />
        <RateCard
          title="Payment success rate"
          value={formatPercent(summary.payment_success_rate_pct)}
          helper="Successful orders ÷ payment attempts"
        />
      </div>

      {/* Funnel Visual */}
      <Card>
        <CardHeader>
          <CardTitle>Acquisition-to-payment funnel</CardTitle>
          <CardDescription>
            Full six-month counts
            {selectedSource !== 'All sources'
              ? ` — filtered to ${selectedSource}`
              : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {stages.map((stage, index) => {
              const count = Number(stage.value ?? 0)
              const rawWidth = maxStageValue > 0 ? (count / maxStageValue) * 100 : 0
              const barWidth = count > 0 ? Math.min(100, Math.max(rawWidth, 2)) : 0

              return (
                <div key={stage.label} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-foreground">
                      {stage.label}
                    </span>
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="text-xs text-muted-foreground">
                        {stage.detail}
                      </span>
                      <span className="font-semibold text-foreground">
                        {formatNumber(stage.value)}
                      </span>
                    </div>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${STAGE_COLORS[index]}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            Note: These stages represent different entities (web sessions for
            browsing and checkout, versus payment attempts and verified order
            records for M-PESA transactions). Bars are scaled to the largest
            stage count for visual comparison rather than strict one-to-one user
            tracking.
          </p>
        </CardContent>
      </Card>

      {/* Campaign Funnel Table */}
      <Card>
        <CardHeader>
          <CardTitle>Campaign funnel breakdown</CardTitle>
          <CardDescription>
            Sorted by total_sessions descending ({sortedRows.length}{' '}
            {sortedRows.length === 1 ? 'row' : 'rows'})
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>utm_source</TableHead>
                <TableHead>utm_medium</TableHead>
                <TableHead>utm_campaign</TableHead>
                <TableHead className="text-right">total_sessions</TableHead>
                <TableHead className="text-right">checkout_sessions</TableHead>
                <TableHead className="text-right">
                  checkout_start_rate_pct
                </TableHead>
                <TableHead className="text-right">payment_attempts</TableHead>
                <TableHead className="text-right">successful_orders</TableHead>
                <TableHead className="text-right">
                  payment_success_rate_pct
                </TableHead>
                <TableHead className="text-right">total_revenue_kes</TableHead>
                <TableHead className="text-right">aov_kes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No campaign rows found for this source filter.
                  </TableCell>
                </TableRow>
              ) : (
                sortedRows.map((row) => (
                  <TableRow
                    key={`${row.utm_source}-${row.utm_medium}-${row.utm_campaign}`}
                  >
                    <TableCell className="font-medium">
                      {row.utm_source}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.utm_medium}
                    </TableCell>
                    <TableCell>{row.utm_campaign}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(row.total_sessions)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(row.checkout_sessions)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPercent(row.checkout_start_rate_pct)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(row.payment_attempts)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(row.successful_orders)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPercent(row.payment_success_rate_pct)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatKes(row.total_revenue_kes)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatKes(row.aov_kes)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export default AcquisitionFunnelTab