import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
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
import { formatChannelTerm, getDefaultDateRange } from '@/lib/format'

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
  const [activeTab, setActiveTab] = useState('overview')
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
  const isInvalidRange = Boolean(start && end && start > end)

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

  useEffect(() => {
    if (!start || !end || start > end) {
      setHealthLoading(false)
      return
    }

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

  const sourceOptions = useMemo(
    () => [
      { label: 'All sources', value: 'All sources' },
      ...sources.map((source) => ({
        label: formatChannelTerm(source) || 'Direct',
        value: source,
      })),
    ],
    [sources],
  )

  const activeError =
    activeTab === 'health' ? healthError : campaignsError
  const isActiveLoading =
    activeTab === 'health' ? healthLoading : campaignsLoading
  const showSourceFilter = activeTab !== 'health'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {/* Compact Header */}
        <header className="flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Revenue &amp; Product Intelligence
            </h1>
            <p className="text-sm text-muted-foreground">
              Verified M-Pesa order revenue (KES · Africa/Nairobi) across a
              synthetic six-month SaaS dataset.
            </p>
          </div>
          <div className="flex h-6 items-center gap-2 text-xs text-muted-foreground">
            {isActiveLoading ? (
              <span className="inline-flex items-center gap-1.5 text-primary">
                <Loader2 className="size-3.5 animate-spin" />
                Updating view...
              </span>
            ) : (
              <span>
                {showSourceFilter
                  ? 'Scope: full 6-month dataset'
                  : 'Scope: selected date range'}
              </span>
            )}
          </div>
        </header>

        {activeError && (
          <Alert variant="destructive" className="rounded-2xl">
            <AlertCircle className="size-4" />
            <AlertTitle>Could not load live data</AlertTitle>
            <AlertDescription>
              {activeError} — confirm Express (port 5000) and Docker Postgres
              are running.
            </AlertDescription>
          </Alert>
        )}

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          {/* Unified Pill Tab + Contextual Source Filter Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="h-11 rounded-full bg-card p-1">
              <TabsTrigger
                value="overview"
                className="rounded-full px-4 text-sm data-[state=active]:bg-secondary data-[state=active]:text-foreground"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="funnel"
                className="rounded-full px-4 text-sm data-[state=active]:bg-secondary data-[state=active]:text-foreground"
              >
                Acquisition Funnel
              </TabsTrigger>
              <TabsTrigger
                value="health"
                className="rounded-full px-4 text-sm data-[state=active]:bg-secondary data-[state=active]:text-foreground"
              >
                Revenue Health
              </TabsTrigger>
            </TabsList>

            {showSourceFilter && (
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="source-filter"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Source
                </label>
                <Select
                  items={sourceOptions}
                  value={selectedSource}
                  onValueChange={(value) =>
                    setSelectedSource(value ?? 'All sources')
                  }
                >
                  <SelectTrigger
                    id="source-filter"
                    className="h-10 w-48 rounded-full border-border bg-card px-4"
                  >
                    <SelectValue placeholder="All sources" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectGroup>
                      {sourceOptions.map((item) => (
                        <SelectItem
                          key={item.value}
                          value={item.value}
                          className="rounded-xl"
                        >
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <TabsContent
            value="overview"
            className={`transition-opacity duration-200 ${
              campaignsLoading && rows.length > 0 ? 'opacity-60' : 'opacity-100'
            }`}
          >
            <OverviewTab
              summary={summary}
              rows={rows}
              selectedSource={selectedSource}
              onSelectSource={setSelectedSource}
              onNavigateToFunnel={() => setActiveTab('funnel')}
              isLoading={campaignsLoading && rows.length === 0}
            />
          </TabsContent>

          <TabsContent
            value="funnel"
            className={`transition-opacity duration-200 ${
              campaignsLoading && rows.length > 0 ? 'opacity-60' : 'opacity-100'
            }`}
          >
            <AcquisitionFunnelTab
              summary={summary}
              rows={rows}
              selectedSource={selectedSource}
              isLoading={campaignsLoading && rows.length === 0}
            />
          </TabsContent>

          <TabsContent
            value="health"
            className={`transition-opacity duration-200 ${
              healthLoading && dailyRevenue.length > 0
                ? 'opacity-60'
                : 'opacity-100'
            }`}
          >
            <RevenueHealthTab
              startDate={dateRange.start}
              endDate={dateRange.end}
              isInvalidRange={isInvalidRange}
              onStartDateChange={(value) =>
                setDateRange((prev) => ({ ...prev, start: value }))
              }
              onEndDateChange={(value) =>
                setDateRange((prev) => ({ ...prev, end: value }))
              }
              onApplyPreset={(days) => setDateRange(getDefaultDateRange(days))}
              dailyRevenue={dailyRevenue}
              orderHealth={orderHealth}
              isLoading={healthLoading && dailyRevenue.length === 0}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App