/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useMemo } from "react"
import { AreaChart } from "@/components/charts/area-chart"
import {
  ChartUnitToggle,
  FullWidthCardSkeleton,
} from "@/components/common/dashboard-cards"
import { Card } from "@/components/ui/card"
import { useChartUnit } from "@/contexts/chart-unit-context"
import { formatHours, sessionCountsToHours } from "@/lib/chart-utils"

export function CumulativeSessions({ data }: { data: any }) {
  const { unit } = useChartUnit()
  const inHours = unit === "hours"
  const sessionsCumulative = data?.charts.sessions_cumulative
  const chartData = useMemo(
    () =>
      inHours && sessionsCumulative
        ? sessionCountsToHours(sessionsCumulative)
        : sessionsCumulative,
    [inHours, sessionsCumulative]
  )
  return (
    <Card
      title="Cumulative total over time"
      className="sm:col-span-6"
      popoverContent="The final total may not match the totals above, because of issues in older data that Focusmate tracks."
      action={<ChartUnitToggle />}
    >
      {data ? (
        <AreaChart
          data={chartData}
          index="start_date"
          categories={["25m", "50m", "75m"]}
          colors={["custom-1", "custom-2", "custom-3"]}
          valueFormatter={
            inHours ? formatHours : (value) => value.toLocaleString()
          }
          allowDecimals={false}
          startEndOnly
          type="stacked"
          fill="solid"
        />
      ) : (
        <FullWidthCardSkeleton />
      )}
    </Card>
  )
}
