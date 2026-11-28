import { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jatin Madan",
    short_name: "Jatin Madan",
    description:
      "Jatin Madan, Engineering Manager 2 and Enterprise AI Program Architect: enterprise AI security and governance, and Microsoft Entra identity modernization.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f4f1",
    theme_color: "#13233b",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
