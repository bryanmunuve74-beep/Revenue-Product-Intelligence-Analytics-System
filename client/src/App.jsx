import { useEffect, useState } from 'react'
import { AlertCircle, Info } from 'lucide-react'
import { getCampaigns, getDailyRevenue, getOrderHealth } from '@/api'
import AcquisitionFunnelTab from '@/components/AcquisitionFunnelTab'
import OverviewTab from '@/components/OverviewTab'
import RevenueHealthTab from '@/components/RevenueHealthTab'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getDefaultDateRange } from '@/lib/format'

const EMPTY_SUMMARY = {
  verified_revenue_kes: 0,
  total_sessions: 0,
  checkout_sessions: 0,
  payment_attempts: 0,
  successful_orders: 0,
  aov_kes: null,
  checkout_start_rate_pct: null,
  payment_success_rate_pct: null,
}

function App() {
  const [selectedSource, setSelectedSource] = useState('All sources')
  const [dateRange, setDateRange] = useState(() => getDefaultDateRange(183))

  const [campaignData, setCampaignData] = useState({
    sources: [],
    summary: EMPTY_SUMMARY,
    rows: [],
  })
  const [dailyRevenue, setDailyRevenue] = useState([])
  const [orderHealth, setOrderHealth] = useState([])

  const [campaignsLoading, setCampaignsLoading] = useState(true)
  const [healthLoading, setHealthLoading] = useState(true)
  const [campaignsError, setCampaignsError] = useState('')
  const [healthError, setHealthError] = useState('')

  const { start, end } = dateRange

  // Fetch campaigns whenever the source filter changes
  useEffect(() => {
    const controller = new AbortController()
    setCampaignsLoading(true)
    setCampaignsError('')

    getCampaigns(selectedSource, controller.signal)
      .then((data) => {
        setCampaignData(data)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setCampaignsError(err.message || 'Could not load campaign data')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCampaignsLoading(false)
        }
      })

    return () => controller.abort()
  }, [selectedSource])

  // Fetch daily revenue and order health whenever the date range changes
  useEffect(() => {
    const controller = new AbortController()
    setHealthLoading(true)
    setHealthError('')

    Promise.all([
      getDailyRevenue({ start, end }, controller.signal),
      getOrderHealth({ start, end }, controller.signal),
    ])
      .then(([revenueRows, healthRows]) => {
        setDailyRevenue(revenueRows)
        setOrderHealth(healthRows)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setHealthError(err.message || 'Could not load revenue health data')
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHealthLoading(false)
        }
      })

    return () => controller.abort()
  }, [start, end])

  const { sources, summary, rows } = campaignData
  const isLoading = campaignsLoading || healthLoading
  const errorMessage = campaignsError || healthError

  const sourceOptions = [
    { label: 'All sources', value: 'All sources' },
    ...sources.map((source) => ({ label: source, value: source })),
  ]

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            SME SaaS Revenue & Product Intelligence
          </h1>
          <p className="text-sm text-muted-foreground">
            Synthetic six-month portfolio dataset (KES, Africa/Nairobi). Revenue
            is calculated from verified M-PESA order records, not browser
            analytics events.
          </p>
        </header>

        {/* Global Source Filter + Notice */}
        <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="shrink-0 space-y-1.5">
            <label
              htmlFor="source-filter"
              className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              Acquisition source
            </label>
            <Select
              items={sourceOptions}
              value={selectedSource}
              onValueChange={(value) => setSelectedSource(value ?? 'All sources')}
            >
              <SelectTrigger id="source-filter" className="w-full sm:w-56">
                <SelectValue placeholder="All sources" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {sourceOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <Alert className="lg:max-w-2xl">
            <Info className="size-4" />
            <AlertTitle>Filter scope</AlertTitle>
            <AlertDescription>
              Campaign and funnel metrics use the full six-month dataset. The
              date range filter in Revenue Health applies only to daily verified
              revenue and order-state counts.
            </AlertDescription>
          </Alert>
        </section>

        {/* Error banner (only shown if a request fails) */}
        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Could not load live data</AlertTitle>
            <AlertDescription>
              {errorMessage} — make sure Express (port 5000) and Docker Postgres
              are running.
            </AlertDescription>
          </Alert>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <p className="text-sm text-muted-foreground">Loading live data...</p>
        )}

        {/* 3-Tab Layout */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="funnel">Acquisition Funnel</TabsTrigger>
            <TabsTrigger value="health">Revenue Health</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab
              summary={summary}
              rows={rows}
              sources={sources}
              selectedSource={selectedSource}
            />
          </TabsContent>

          <TabsContent value="funnel">
            <AcquisitionFunnelTab
              summary={summary}
              rows={rows}
              selectedSource={selectedSource}
            />
          </TabsContent>

          <TabsContent value="health">
            <RevenueHealthTab
              startDate={dateRange.start}
              endDate={dateRange.end}
              onStartDateChange={(value) =>
                setDateRange((prev) => ({ ...prev, start: value }))
              }
              onEndDateChange={(value) =>
                setDateRange((prev) => ({ ...prev, end: value }))
              }
              onResetDates={() => setDateRange(getDefaultDateRange(183))}
              dailyRevenue={dailyRevenue}
              orderHealth={orderHealth}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App