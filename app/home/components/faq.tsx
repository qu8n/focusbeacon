"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Subheading } from "@/components/ui/heading"
import { LinkInternal } from "@/components/ui/link-internal"
import { ReactNode } from "react"

const faq: { question: string; answer: string | ReactNode }[] = [
  {
    question: "Are you affiliated with Focusmate?",
    answer: (
      <section className="space-y-2">
        <p>No. Focusbeacon is an unofficial project, separate from Focusmate.</p>
        <p>
          A Focusmate software engineer (thanks, David) worked closely with us
          on the app and the sign-in flow. Focusbeacon was also the first
          non-commercial service the Focusmate team let use &ldquo;Sign in with
          Focusmate&rdquo;.
        </p>
      </section>
    ),
  },
  {
    question: "How much does this cost?",
    answer: (
      <p>
        Nothing. Focusbeacon is free and will stay free. The{" "}
        <LinkInternal href="/about" className="underline">
          About page
        </LinkInternal>{" "}
        explains why.
      </p>
    ),
  },
  {
    question: "What is your privacy policy?",
    answer: (
      <p>
        Focusbeacon does not sell your personal data, and stores only a few
        details about your account. The{" "}
        <LinkInternal href="/privacy" className="underline">
          Privacy page
        </LinkInternal>{" "}
        lists each one.
      </p>
    ),
  },
]

export function FAQ() {
  return (
    <div className="flex flex-col gap-2">
      <Subheading>Frequently asked questions</Subheading>

      <Accordion type="multiple" className="w-full">
        {faq.map((item, index) => (
          <AccordionItem value={`item-${index}`} key={index}>
            <AccordionTrigger>{item.question}</AccordionTrigger>
            <AccordionContent>{item.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
