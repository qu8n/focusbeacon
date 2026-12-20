/* eslint-disable @typescript-eslint/no-explicit-any */

import { ThirdWidthCardSkeleton } from "@/components/common/dashboard-cards"
import { FlameIcon } from "@/components/common/flame-icon"
import { Card } from "@/components/ui/card"
import { Stat } from "@/components/ui/stat"
import { useToast } from "@/hooks/use-toast"
import { RiStackLine } from "@remixicon/react"
import { QueryObserverResult, RefetchOptions } from "@tanstack/react-query"
import confetti from "canvas-confetti"
import { useEffect } from "react"
import SlotCounter from "react-slot-counter"

export function DailyStreak({
  data,
  refetch,
}: {
  data: any
  refetch: (options?: RefetchOptions) => Promise<QueryObserverResult>
}) {
  const { toast } = useToast()

  useEffect(() => {
    if (data?.daily_streak_increased) {
      // Wrap inside useEffect to avoid warning "Cannot update a component (Toaster)
      // while rendering a different component (Streak)", which occurs when updating
      // the state of a component during the rendering phase of another component
      setTimeout(() => {
        toast({
          description: `Daily streak: ${data.daily_streak} ${data.daily_streak === 1 ? "day" : "days"}`,
          className: "bg-orange-50 border border-orange-400 text-orange-700",
        })
        refetch()
      }, 1000)

      setTimeout(() => {
        const end = Date.now() + 1000 // 1s
        const colors = ["#E2B352"] // matches custom-1 in tailwind.config.ts
        const frame = () => {
          if (Date.now() > end) return
          confetti({
            particleCount: 1,
            angle: 60,
            spread: 55,
            startVelocity: 60,
            origin: { x: 0, y: 0.5 },
            colors: colors,
          })
          confetti({
            particleCount: 1,
            angle: 120,
            spread: 55,
            startVelocity: 60,
            origin: { x: 1, y: 0.5 },
            colors: colors,
          })
          requestAnimationFrame(frame)
        }
        frame()
      }, 2000)
    }
  }, [data, toast, refetch])

  return (
    <Card
      icon={<RiStackLine size={16} className="opacity-40" />}
      title="Daily streak"
      className="sm:col-span-3"
      popoverContent="Days in a row with at least one completed session. Weekend sessions count, and a skipped weekend doesn't break the streak."
    >
      {data ? (
        <Stat>
          <div className="flex flex-row items-center gap-1">
            <div className="font-semibold text-3xl/8 sm:text-2xl/8">
              {data.daily_streak_increased ? (
                <SlotCounter
                  value={data.daily_streak}
                  animateOnVisible={{
                    triggerOnce: true,
                    rootMargin: "0px 0px -100px 0px",
                  }}
                />
              ) : (
                <span>{data.daily_streak}</span>
              )}
            </div>
            {data.daily_streak > 1 && <FlameIcon />}
          </div>
        </Stat>
      ) : (
        <ThirdWidthCardSkeleton />
      )}
    </Card>
  )
}
