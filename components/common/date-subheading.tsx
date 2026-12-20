import { Strong, Text } from "@/components/ui/text"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "../ui/button"
import { RiCameraLine } from "@remixicon/react"
import { cx } from "@/lib/tw-class-merge"

export function DashboardSubheading({
  title,
  dateRange,
  takeScreenshot,
  popoverContent,
  extraControls,
}: {
  title: string
  dateRange: string | undefined | null
  takeScreenshot?: () => void
  popoverContent?: string
  extraControls?: React.ReactNode
}) {
  return (
    <div className="sm:col-span-6">
      <div className="flex flex-row items-center justify-between">
        <Strong className="text-base">{title}</Strong>

        <div className="flex flex-row gap-2 items-center">
          {extraControls}

          {takeScreenshot && popoverContent && (
            <Button
              outline
              size="sm"
              onClick={takeScreenshot}
              disabled={dateRange === undefined}
              aria-label={popoverContent}
              title={popoverContent}
              className="hidden sm:inline-flex sm:size-7 sm:px-0 sm:py-0"
            >
              <RiCameraLine size={16} />
            </Button>
          )}
        </div>
      </div>

      <div className="relative flex items-center gap-3">
        {dateRange === undefined ? (
          <Skeleton className="h-[24px] w-[210px]" />
        ) : dateRange === null ? null : (
          <Text>{dateRange}</Text>
        )}

        {/* Horizontal line */}
        <div
          className={cx(
            "sm:block hidden flex-grow border-t border-stone-300 border-dashed",
            dateRange === null && "mt-3"
          )}
        />
      </div>
    </div>
  )
}
