import HomeSections from "@/components/HomeSections";

/** The GitHub section is fetched at runtime (src/lib/github.ts caches it for 6 hours). */
export const dynamic = "force-dynamic";

export default function Home() {
  return <HomeSections />;
}
