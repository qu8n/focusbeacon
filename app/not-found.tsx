import { LinkInternal } from "@/components/ui/link-internal"
import { Text, TextLink } from "@/components/ui/text"

export default function NotFound() {
  return (
    <div className="mt-4">
      <Text>This page doesn&apos;t exist.</Text>
      <Text>
        <LinkInternal href="/home">
          <TextLink>Back to home</TextLink>
        </LinkInternal>
      </Text>
    </div>
  )
}
