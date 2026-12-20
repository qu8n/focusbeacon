"use client"

import { cx } from "@/lib/tw-class-merge"

/** A row of equal-width buttons for picking one of a few mutually exclusive
 * options — the week-start day, the weekly goal's unit. */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex rounded-lg bg-stone-950/5 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          // Which option is active was conveyed by background colour alone,
          // so assistive technology -- and anyone who cannot distinguish the
          // two shades -- had no way to tell
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            "flex-1 rounded-md px-4 py-2 text-base/6 transition-colors sm:py-1 sm:text-sm/6",
            value === option.value
              ? "bg-[#FDFDFA] font-medium text-stone-950 shadow-sm"
              : "text-stone-500 hover:text-stone-800"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
