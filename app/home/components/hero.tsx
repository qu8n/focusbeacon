import { Heading } from "@/components/ui/heading"
import { hero } from "@/app/home/components/config"
import { RiArrowRightSLine } from "@remixicon/react"
import { SigninButton } from "@/components/common/signin-button"
import { LinkInternal } from "@/components/ui/link-internal"
import { HeroPreview } from "@/app/home/components/hero-preview"

export function Hero() {
  return (
    <div className="mt-8 grid items-center gap-10 md:grid-cols-2 md:gap-12">
      <div className="flex flex-col items-start gap-5">
        <Heading className="text-4xl/[1.1] font-medium tracking-tight sm:text-5xl/[1.08]">
          {hero.title}
        </Heading>

        <p className="max-w-md text-lg/7 text-stone-600">{hero.description}</p>

        <div className="mt-1 flex flex-row items-center gap-5">
          <SigninButton text={hero.buttonText} size="lg" />

          <LinkInternal
            href="/dashboard/streak?demo=true"
            className="inline-flex items-center gap-0.5 text-sm/6 font-medium text-stone-700 transition-colors hover:text-stone-950"
          >
            View demo
            <RiArrowRightSLine className="text-stone-400" size={16} />
          </LinkInternal>
        </div>
      </div>

      <HeroPreview />
    </div>
  )
}
