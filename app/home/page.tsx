"use client"

import { Hero } from "@/app/home/components/hero"
import { Reviews } from "@/app/home/components/reviews"
import { CallToAction } from "@/app/home/components/cta"
import { FAQ } from "@/app/home/components/faq"
import { FadeIn } from "@/components/common/fade-in"

export default function Home() {
  return (
    <div className="flex flex-col gap-16">
      {sections.map((section, index) => (
        <FadeIn
          key={section.key}
          index={index}
          initial={{ opacity: 0, y: 8 }}
          animationDefinition={{
            opacity: 1,
            y: 0,
            transition: {
              delay: index * 0.06,
              duration: 0.4,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
        >
          {section.component}
        </FadeIn>
      ))}
    </div>
  )
}

const sections = [
  { component: <Hero />, key: "hero" },
  { component: <Reviews />, key: "reviews" },
  { component: <FAQ />, key: "faq" },
  { component: <CallToAction />, key: "cta" },
]
