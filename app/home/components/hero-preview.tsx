import { Card } from "@/components/ui/card"
import { FlameIcon } from "@/components/common/flame-icon"

const MONTHS = [
  { label: "Sep", counts: [22, 15, 4] },
  { label: "Oct", counts: [25, 18, 5] },
  { label: "Nov", counts: [28, 22, 5] },
  { label: "Dec", counts: [30, 26, 7] },
]

const SEGMENT_CLASS_NAMES = ["bg-custom-1", "bg-custom-2", "bg-custom-3"]
const LEGEND = ["25m", "50m", "75m"]
const TALLEST = Math.max(
  ...MONTHS.map((month) => month.counts.reduce((sum, count) => sum + count, 0))
)

export function HeroPreview() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-4 select-none">
      <Card className="p-5">
        <p className="text-sm/6 text-stone-500">Daily streak</p>
        <p className="mt-1 flex items-center gap-1 text-3xl/8 font-semibold tabular-nums">
          12
          <FlameIcon />
        </p>
      </Card>

      <Card className="p-5">
        <p className="text-sm/6 text-stone-500">Hours this month</p>
        <p className="mt-1 text-3xl/8 font-semibold tabular-nums">42</p>
      </Card>

      <Card className="col-span-2 p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm/6 font-medium text-stone-950">
            Sessions by month
          </p>
          <div className="flex gap-3">
            {LEGEND.map((label, index) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 text-xs/4 text-stone-500"
              >
                <span
                  className={`size-2 rounded-sm ${SEGMENT_CLASS_NAMES[index]}`}
                />
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 flex h-40 items-end gap-4 border-b border-stone-950/10">
          {MONTHS.map((month) => {
            const total = month.counts.reduce((sum, count) => sum + count, 0)
            return (
              <div
                key={month.label}
                className="flex h-full flex-1 flex-col justify-end"
              >
                <p className="mb-1 text-center text-xs/4 text-stone-500 tabular-nums">
                  {total}
                </p>
                <div
                  className="flex flex-col-reverse overflow-hidden rounded-t"
                  style={{ height: `${(total / TALLEST) * 80}%` }}
                >
                  {month.counts.map((count, index) => (
                    <div
                      key={index}
                      className={SEGMENT_CLASS_NAMES[index]}
                      style={{ flexGrow: count }}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-2 flex gap-4">
          {MONTHS.map((month) => (
            <p
              key={month.label}
              className="flex-1 text-center text-xs/4 text-stone-500"
            >
              {month.label}
            </p>
          ))}
        </div>
      </Card>
    </div>
  )
}
