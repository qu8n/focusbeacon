import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RiInformation2Line } from "@remixicon/react"
import { useState } from "react"

export function InfoPopover({ children }: { children: string }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = hovered || focused || pinned

  const dismiss = () => {
    setHovered(false)
    setFocused(false)
    setPinned(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => (next ? setPinned(true) : dismiss())}
    >
      <PopoverTrigger
        aria-label="More information"
        aria-description={children}
        aria-haspopup={undefined}
        aria-expanded={undefined}
        aria-controls={undefined}
        className="rounded-md p-1 text-stone-400 transition-colors hover:bg-stone-950/5 hover:text-stone-600"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true)
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) setFocused(true)
        }}
        onBlur={() => {
          setFocused(false)
          setPinned(false)
        }}
        onClick={(event) => {
          if (open && !pinned) event.preventDefault()
        }}
      >
        <RiInformation2Line size={14} />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        role="tooltip"
        aria-hidden
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        className="pointer-events-none w-auto max-w-64 rounded-lg border-stone-950/10 bg-[#FDFDFA] px-3 py-2 text-xs/5 text-stone-600 shadow-md"
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
