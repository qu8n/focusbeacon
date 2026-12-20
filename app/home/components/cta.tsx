import { Subheading } from "@/components/ui/heading"
import { cta, hero } from "@/app/home/components/config"
import { SigninButton } from "@/components/common/signin-button"

export function CallToAction() {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-orange-300/40 bg-orange-300/20 p-6 sm:flex-row sm:items-center">
      <Subheading>{cta.title}</Subheading>

      <SigninButton text={hero.buttonText} size="lg" />
    </div>
  )
}
