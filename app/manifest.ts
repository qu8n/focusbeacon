import { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Focusbeacon",
    short_name: "Focusbeacon",
    description:
      "Focusbeacon shows Focusmate users their session stats: streaks, hours, weekly goals, and the times of day they work best.",
    start_url: "/",
    display: "standalone",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  }
}
