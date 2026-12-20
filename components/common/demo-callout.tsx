import { LinkInternal } from "@/components/ui/link-internal"

export function DemoCallout() {
  return (
    <p className="flex flex-wrap items-center gap-x-2 rounded-lg bg-yellow-50 px-4 py-2 text-sm/6 text-yellow-900">
      <span className="font-medium">Demo</span>
      <span>This is sample data.</span>
      <LinkInternal href="/home" className="underline underline-offset-2">
        Back to home
      </LinkInternal>
    </p>
  )
}
