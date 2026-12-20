import { Footnote } from "@/components/ui/text"
import { Subheading } from "@/components/ui/heading"
import { reviews } from "@/app/home/components/config"

function ReviewCard({ name, review }: { name: string; review: string }) {
  return (
    <figure className="rounded-xl border border-stone-950/10 bg-[#FDFDFA] p-4">
      <blockquote className="text-sm/6 text-stone-700">{review}</blockquote>
      <figcaption className="mt-2 text-sm/6 text-stone-500">{name}</figcaption>
    </figure>
  )
}

export function Reviews() {
  return (
    <section>
      <Subheading className="mb-4">{reviews.title}</Subheading>

      <div className="grid items-start gap-4 md:grid-cols-3">
        {reviews.columns.map((column, index) => (
          <div key={index} className="flex flex-col gap-4">
            {column.map((review) => (
              <ReviewCard key={review.name} {...review} />
            ))}
          </div>
        ))}
      </div>

      <Footnote className="mt-4">{reviews.footnote}</Footnote>
    </section>
  )
}
