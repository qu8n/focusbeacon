import { CalendarData, ResponsiveTimeRange } from "@nivo/calendar"
import { useCallback, useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { Strong, Text } from "@/components/ui/text"
import { getFormattedDate } from "@/lib/date"
import { Divider } from "@/components/ui/divider"
import { useWeekStart } from "@/contexts/week-start-context"
import { cx } from "@/lib/tw-class-merge"

const svgSizeReduction = 0.05

function DaySvg({ color }: { color: string }) {
  return (
    <svg
      width={300 * svgSizeReduction}
      height={170 * svgSizeReduction}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        width={150 * svgSizeReduction}
        height={150 * svgSizeReduction}
        x={10 * svgSizeReduction}
        y={10 * svgSizeReduction}
        rx={30 * svgSizeReduction}
        ry={30 * svgSizeReduction}
        fill={color}
      />
    </svg>
  )
}

type HoveredDay = {
  day: string
  value: number
  color: string
  x: number
  y: number
}

const TOOLTIP_EDGE_MARGIN = 96
const TOOLTIP_FLIP_BELOW = 104

function DayTooltip({
  hovered,
  valueLabel,
}: {
  hovered: HoveredDay
  valueLabel: (value: number) => string
}) {
  // Can't directly call new Date(day) because day is already in
  // local time (Date assumes UTC time)
  const [y, m, d] = hovered.day.split("-").map(Number)
  const date = new Date(y, m - 1, d) // month is 0-indexed
  const left = Math.min(
    Math.max(hovered.x, TOOLTIP_EDGE_MARGIN),
    window.innerWidth - TOOLTIP_EDGE_MARGIN
  )
  const below = hovered.y < TOOLTIP_FLIP_BELOW

  return createPortal(
    <div
      role="tooltip"
      className={cx(
        "pointer-events-none fixed z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-stone-950/10 bg-[#FDFDFA] py-2 shadow-md",
        !below && "-translate-y-full"
      )}
      style={{ left, top: below ? hovered.y + 20 : hovered.y - 12 }}
    >
      <Text className="px-3">
        <Strong>{getFormattedDate(date)}</Strong>
      </Text>
      <Divider className="my-2" />
      <div className="flex items-center px-3">
        <DaySvg color={hovered.color} />
        <Text>{valueLabel(hovered.value)}</Text>
      </div>
    </div>,
    document.body
  )
}

export function Heatmap({
  data,
  valueLabel = (value) => `${value} session${value !== 1 ? "s" : ""}`,
}: {
  data: {
    data: CalendarData["data"]
    from: CalendarData["from"]
    to: CalendarData["to"]
  }
  valueLabel?: (value: number) => string
}) {
  const { weekStart } = useWeekStart()
  const [hovered, setHovered] = useState<HoveredDay | null>(null)

  const showDay = useCallback(
    (
      datum: { day: string; value?: number; color: string },
      event: React.MouseEvent
    ) => {
      setHovered({
        day: datum.day,
        value: Number(datum.value),
        color: datum.color,
        x: event.clientX,
        y: event.clientY,
      })
    },
    []
  )

  useEffect(() => {
    if (!hovered) return
    const hide = () => setHovered(null)
    window.addEventListener("scroll", hide, true)
    return () => window.removeEventListener("scroll", hide, true)
  }, [hovered])

  const hideDay = useCallback(() => setHovered(null), [])

  const chart = useMemo(
    () => (
      <ResponsiveTimeRange
        data={data.data}
        from={data.from}
        to={data.to}
        direction={"horizontal"}
        firstWeekday={weekStart}
        weekdayTicks={[0, 2, 4, 6]}
        weekdayLegendOffset={60}
        monthLegend={(_year: number, _month: number, date: Date) => {
          // Manually get the month and year because Nivo can't infer
          // these values automatically from our data
          return date
            .toLocaleString("default", {
              month: "short",
              year: "2-digit",
            })
            .replace(" ", "-")
        }}
        monthLegendOffset={20}
        emptyColor="#EDEAE3"
        colors={["#ffedd5", "#fdba74", "#f97316"]}
        margin={{ top: 50, right: 20, bottom: 0, left: 0 }}
        dayBorderWidth={3}
        dayBorderColor="#FDFDFA"
        dayRadius={4}
        tooltip={() => null}
        onMouseEnter={showDay}
        onMouseMove={showDay}
        onMouseLeave={hideDay}
      />
    ),
    [data, weekStart, showDay, hideDay]
  )

  return (
    // A parent container with height is required for a Nivo Responsive
    // component to know how much space it should occupy
    <div className="overflow-x-auto overflow-y-hidden">
      <div className="h-[155px] w-full min-w-[780px] lg:h-[176px]">{chart}</div>
      {hovered && <DayTooltip hovered={hovered} valueLabel={valueLabel} />}
    </div>
  )
}
