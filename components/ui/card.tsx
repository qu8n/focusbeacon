// Tremor Raw Card [v0.0.0]

import { forwardRef, ReactNode } from "react"
import { Slot } from "@radix-ui/react-slot"

import { cx } from "@/lib/tw-class-merge"
import { Text, Strong } from "@/components/ui/text"
import { InfoPopover } from "../common/info-popover"
interface CardProps extends React.ComponentPropsWithoutRef<"div"> {
  asChild?: boolean
  icon?: ReactNode
  title?: string
  subtitle?: string
  popoverContent?: string
  action?: ReactNode
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      asChild,
      icon,
      title,
      subtitle,
      popoverContent,
      action,
      ...props
    },
    forwardedRef
  ) => {
    const Component = asChild ? Slot : "div"
    return (
      <Component
        ref={forwardedRef}
        className={cx(
          "relative w-full rounded-xl border p-6 text-left shadow-sm",
          "bg-[#FDFDFA]",
          "border-stone-200",
          className
        )}
        {...props}
      >
        {title && (
          <div className="mb-1 flex flex-row items-center gap-1">
            {icon}
            <div className="flex w-full min-w-0 flex-col">
              <div className="flex flex-row items-center justify-between gap-3">
                <div className="flex min-w-0 flex-row items-center gap-0.5">
                  <Text>
                    <Strong>{title}</Strong>
                  </Text>
                  {popoverContent ? (
                    <InfoPopover>{popoverContent}</InfoPopover>
                  ) : null}
                </div>
                {action}
              </div>
              {subtitle ? <Text>{subtitle}</Text> : null}
            </div>
          </div>
        )}
        {props.children}
      </Component>
    )
  }
)

Card.displayName = "Card"

export { Card, type CardProps }
