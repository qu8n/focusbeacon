/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { RiTimeLine, RiUser3Line, RiVideoOnLine } from "@remixicon/react"
import { Card } from "@/components/ui/card"
import { Stat } from "@/components/ui/stat"
import { BarChart, Legend } from "@/components/charts/bar-chart"
import { DonutChart } from "@/components/charts/donut-chart"
import { Text } from "@/components/ui/text"
import { Skeleton } from "@/components/ui/skeleton"
import { useChartUnit } from "@/contexts/chart-unit-context"
import { cx } from "@/lib/tw-class-merge"
import {
  AvailableChartColorsKeys,
  ChartUnit,
  formatHours,
  sessionCountsToHours,
} from "@/lib/chart-utils"
import { ReactNode } from "react"

type PeriodKey = "curr_period" | "prev_period" | "daily"

// Most periods read naturally as "vs. last <period>", but "vs. last day" does
// not, so days get their own phrasing.
const DELTA_LABELS: Record<string, string> = { day: "vs. yesterday" }

function deltaLabel(periodType: string) {
  return DELTA_LABELS[periodType] ?? `vs. last ${periodType}`
}

export function ThirdWidthCardSkeleton() {
  return <Skeleton className="h-[32px] w-full" />
}

function PieCardSkeleton() {
  return <Skeleton className="h-[165px] w-full" />
}

export function FullWidthCardSkeleton() {
  return <Skeleton className="h-[320px] w-full" />
}

export function TotalSessions({
  data,
  periodKey = "curr_period",
}: {
  data: any
  periodKey?: PeriodKey
}) {
  const hasDelta = data?.[periodKey]?.sessions_delta
  return (
    <Card
      icon={<RiVideoOnLine size={16} className="opacity-40" />}
      title="Total sessions"
      className="sm:col-span-2"
    >
      {data ? (
        <Stat
          value={data[periodKey].sessions_total}
          changeVal={hasDelta ? hasDelta : undefined}
          changeText={
            hasDelta ? deltaLabel(data[periodKey].period_type) : undefined
          }
        />
      ) : (
        <ThirdWidthCardSkeleton />
      )}
    </Card>
  )
}

export function TotalHours({
  data,
  periodKey = "curr_period",
}: {
  data: any
  periodKey?: PeriodKey
}) {
  const hasDelta = data?.[periodKey]?.hours_delta
  return (
    <Card
      icon={<RiTimeLine size={16} className="opacity-40" />}
      title="Total hours"
      className="sm:col-span-2"
    >
      {data ? (
        <Stat
          value={data[periodKey].hours_total}
          changeVal={hasDelta ? hasDelta : undefined}
          changeText={
            hasDelta ? deltaLabel(data[periodKey].period_type) : undefined
          }
        />
      ) : (
        <ThirdWidthCardSkeleton />
      )}
    </Card>
  )
}

export function TotalPartners({
  data,
  periodKey = "curr_period",
}: {
  data: any
  periodKey?: PeriodKey
}) {
  return (
    <Card
      icon={<RiUser3Line size={16} className="opacity-40" />}
      title="Total partners"
      className="sm:col-span-2"
      popoverContent="In a group session, only the host counts as a partner."
    >
      {data ? (
        <Stat
          value={data[periodKey].partners_total}
          changeText={`${data[periodKey].partners_repeat.toLocaleString()} repeat`}
        />
      ) : (
        <ThirdWidthCardSkeleton />
      )}
    </Card>
  )
}

const CHART_UNIT_OPTIONS: { value: ChartUnit; label: string }[] = [
  { value: "sessions", label: "Sessions" },
  { value: "hours", label: "Hours" },
]

export function ChartUnitToggle() {
  const { unit, setUnit } = useChartUnit()
  return (
    <div
      role="group"
      aria-label="Chart unit"
      className="inline-flex shrink-0 rounded-md bg-stone-950/5 p-0.5"
    >
      {CHART_UNIT_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={unit === option.value}
          onClick={() => setUnit(option.value)}
          className={cx(
            "rounded px-1.5 py-1 text-xs/4 transition-colors sm:py-0.5",
            unit === option.value
              ? "bg-white text-stone-700 shadow-sm"
              : "text-stone-400 hover:text-stone-600"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function formatSessions(value: number) {
  return value.toLocaleString()
}

export function SessionsByPeriod({
  periodType,
  chartData,
}: {
  periodType: string
  chartData: any
}) {
  const { unit } = useChartUnit()
  const inHours = unit === "hours"
  return (
    <Card
      title={`Breakdown by ${periodType}`}
      className="sm:col-span-6"
      action={<ChartUnitToggle />}
    >
      {chartData ? (
        <BarChart
          data={inHours ? sessionCountsToHours(chartData) : chartData}
          index="start_period_str"
          categories={["25m", "50m", "75m"]}
          type="stacked"
          colors={["custom-1", "custom-2", "custom-3"]}
          valueFormatter={inHours ? formatHours : formatSessions}
          allowDecimals={false}
          yAxisWidth={40}
          legendPosition="left"
        />
      ) : (
        <FullWidthCardSkeleton />
      )}
    </Card>
  )
}

// A pie's percentages have to be relative to the pie itself. Taking the
// denominator from anywhere else lets it drift from the slices: the lifetime
// tab used to divide by the profile's total session count while the slices
// counted only completed sessions, so its percentages summed to ~95%.
function sumSlices(slices: Record<string, number>[], valueKey: string) {
  return slices.reduce((total, slice) => total + slice[valueKey], 0)
}

// An empty pie makes the denominator 0, which would render "0 (NaN%)".
function toPercentage(amount: number, total: number) {
  return total > 0 ? Math.round((amount / total) * 100) : 0
}

function usePieValues(chartData: any[] | undefined) {
  const { unit } = useChartUnit()
  const inHours = unit === "hours"
  const valueKey = inHours ? "hours" : "amount"
  const total = sumSlices(chartData ?? [], valueKey)
  const formatSlice = (value: number) =>
    `${inHours ? formatHours(value) : formatSessions(value)} (${toPercentage(value, total)}%)`
  return { valueKey, formatSlice }
}

const PIE_ROW_CLASS_NAME =
  "flex justify-between border-b border-stone-200 last:border-none py-2 last:pb-0"

export function SessionsByPunctuality({ data }: { data: any }) {
  const punctuality = data?.charts?.punctuality
  const chartData = punctuality?.data
  const { valueKey, formatSlice } = usePieValues(chartData)
  return (
    <PieChartCard
      chartData={chartData}
      title="Breakdown by punctuality"
      popoverContent="On time means you joined within 1 minute of the start. If you booked a slot after it began, the minute counts from when you booked."
      categories={["On time", "Late"]}
      colors={["custom-4", "custom-5"]}
      category="punctuality"
      tableContent={
        punctuality && (
          <>
            <Text className={PIE_ROW_CLASS_NAME}>
              <span>{chartData[0].punctuality}</span>
              <span>{formatSlice(chartData[0][valueKey])}</span>
            </Text>
            <Text className={PIE_ROW_CLASS_NAME}>
              <span>Average</span>
              <span>{punctuality.avg}</span>
            </Text>
            <Text className={PIE_ROW_CLASS_NAME}>
              <span>Median</span>
              <span>{punctuality.median}</span>
            </Text>
          </>
        )
      }
    />
  )
}

export function SessionsByDuration({ data }: { data: any }) {
  const chartData = data?.charts?.duration
  const { valueKey, formatSlice } = usePieValues(chartData)
  return (
    <PieChartCard
      chartData={chartData}
      title="Breakdown by duration"
      categories={["25m", "50m", "75m"]}
      colors={["custom-1", "custom-2", "custom-3"]}
      category="duration"
      tableContent={
        <>
          {chartData &&
            chartData.map((item: Record<string, any>) => (
              <Text key={item.duration} className={PIE_ROW_CLASS_NAME}>
                <span>{item.duration}</span>
                <span>{formatSlice(item[valueKey])}</span>
              </Text>
            ))}
        </>
      }
    />
  )
}

function PieChartCard({
  chartData,
  title,
  popoverContent,
  categories,
  colors,
  category,
  tableContent,
}: {
  chartData: any
  title: string
  popoverContent?: string
  categories: string[]
  colors: AvailableChartColorsKeys[]
  category: string
  tableContent?: ReactNode
}) {
  const { valueKey, formatSlice } = usePieValues(chartData)
  return (
    <Card
      title={title}
      className="sm:col-span-3"
      popoverContent={popoverContent}
      action={<ChartUnitToggle />}
    >
      {chartData ? (
        <>
          <Legend categories={categories} colors={colors} />

          <div className="grid md:grid-cols-2 grid-cols-1 items-center mt-3">
            <DonutChart
              data={chartData}
              variant="pie"
              category={category}
              value={valueKey}
              colors={colors}
              valueFormatter={formatSlice}
              className="mx-auto md:ml-3"
            />

            <div className="flex flex-col">{tableContent}</div>
          </div>
        </>
      ) : (
        <PieCardSkeleton />
      )}
    </Card>
  )
}

export function SessionsByHour({ chartData }: { chartData: any }) {
  const { unit } = useChartUnit()
  const inHours = unit === "hours"
  return (
    <Card
      title="Breakdown by hour of the day"
      className="sm:col-span-6"
      popoverContent="A session counts in the hour it starts. One that starts at 7:15am goes in the 7 AM bar."
      action={<ChartUnitToggle />}
    >
      {chartData ? (
        <BarChart
          index="start_time_hour"
          categories={["25m", "50m", "75m"]}
          type="stacked"
          data={inHours ? sessionCountsToHours(chartData) : chartData}
          colors={["custom-1", "custom-2", "custom-3"]}
          valueFormatter={inHours ? formatHours : formatSessions}
          allowDecimals={false}
          yAxisWidth={40}
          tickGap={28}
          legendPosition="left"
        />
      ) : (
        <FullWidthCardSkeleton />
      )}
    </Card>
  )
}
