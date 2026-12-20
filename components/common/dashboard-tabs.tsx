"use client"

import { cx } from "@/lib/tw-class-merge"
import { motion } from "framer-motion"
import { useSelectedLayoutSegment } from "next/navigation"
import { useContext, useState } from "react"
import { LinkInternal } from "@/components/ui/link-internal"
import { DemoModeContext } from "@/components/common/providers"

const TAB_NAMES = ["streak", "week", "month", "year", "lifetime"]

export function DashboardTabs({ className }: { className?: string }) {
  const [currTab, setCurrTab] = useState(useSelectedLayoutSegment())
  const demoMode = useContext(DemoModeContext)

  return (
    <div
      className={cx(
        "sticky top-0 z-30 -mx-6 mt-4 bg-[#F3F1EB]/90 px-6 py-2 backdrop-blur-sm",
        className
      )}
    >
      <div className="flex w-fit max-w-full overflow-x-auto rounded-lg bg-stone-950/5 p-1">
        {TAB_NAMES.map((tabName) => (
          <div
            key={tabName}
            className={cx(
              "relative transition-colors",
              "inline-flex px-3 py-1 text-sm/6 font-medium",
              "text-stone-700",
              "hover:text-stone-600"
            )}
            style={{
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {currTab === tabName && (
              <motion.span
                layoutId="bubble"
                className="absolute inset-0 z-10 rounded-md bg-[#FDFDFA] shadow-sm"
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <LinkInternal
              prefetch={false}
              className="capitalize z-20 hover:text-stone-600"
              href={`/dashboard/${tabName}${demoMode ? "?demo=true" : ""}`}
              onClick={() => setCurrTab(tabName)}
            >
              {tabName}
            </LinkInternal>
          </div>
        ))}
      </div>
    </div>
  )
}
