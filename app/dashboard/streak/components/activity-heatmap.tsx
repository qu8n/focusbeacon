/* eslint-disable @typescript-eslint/no-explicit-any */

import { Heatmap } from "@/components/charts/heatmap"
import { ChartUnitToggle } from "@/components/common/dashboard-cards"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useChartUnit } from "@/contexts/chart-unit-context"
import { formatHours } from "@/lib/chart-utils"

export function ActivityHeatmap({ data }: { data: any }) {
  const { unit } = useChartUnit()
  const inHours = unit === "hours"
  return (
    <Card
      title="Heatmap"
      subtitle={
        data &&
        (inHours
          ? `${data.time_heatmap_data.past_year_hours.toLocaleString()} hours in the last year`
          : `${data.heatmap_data.past_year_sessions.toLocaleString()} sessions in the last year`)
      }
      className="sm:col-span-6"
      action={<ChartUnitToggle />}
    >
      {data ? (
        inHours ? (
          <Heatmap data={data.time_heatmap_data} valueLabel={formatHours} />
        ) : (
          <Heatmap data={data.heatmap_data} />
        )
      ) : (
        <>
          <Skeleton className="w-[180px] h-[18px]" />
          <Skeleton className="mt-6 w-full h-[138px]" />
        </>
      )}
    </Card>
  )
}
