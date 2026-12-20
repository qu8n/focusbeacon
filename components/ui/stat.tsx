import { Badge } from "@/components/ui/badge"

export function Stat({
  children,
  value,
  changeVal,
  changeText,
}: {
  children?: React.ReactNode
  value?: string | React.ReactNode
  changeVal?: number
  changeText?: string
}) {
  let changeStr
  let changeBadgeColor: "stone" | "lime" | "neutral" | undefined
  if (changeVal?.toString()) {
    changeStr = changeVal > 0 ? `+${changeVal}` : `${changeVal}`
    changeBadgeColor =
      changeVal === 0 ? "stone" : changeVal > 0 ? "lime" : "neutral"
  }

  return (
    <div>
      {children}

      <div className="flex flex-row flex-wrap items-center gap-x-3 gap-y-1">
        <div className="font-semibold tabular-nums text-3xl/8 sm:text-2xl/8">
          {value?.toLocaleString()}
        </div>

        <div className="whitespace-nowrap tabular-nums text-sm/6 sm:text-xs/6">
          {changeStr && <Badge color={changeBadgeColor}>{changeStr}</Badge>}{" "}
          {changeText && <span className="text-stone-500">{changeText}</span>}
        </div>
      </div>
    </div>
  )
}
