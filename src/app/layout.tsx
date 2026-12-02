import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { JsonLd } from "@/components/JsonLd";
import { getSiteGraph } from "@/lib/structuredData";
import { OG_IMAGE } from "@/lib/seo";
import { PERSON_NAME, SITE_URL, X_HANDLE } from "@/lib/profile";

const DEFAULT_TITLE = "Jatin Madan — Enterprise AI Security & Microsoft Entra Identity";
const DEFAULT_DESCRIPTION =
  "Jatin Madan is an Engineering Manager 2 and Enterprise AI Program Architect at Deloitte, working on enterprise AI security and governance and Microsoft Entra identity modernization.";

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
const bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Pages set their own title; the template adds the name. No root canonical:
  // every page declares its own, so nothing inherits the home page's.
  title: {
    default: DEFAULT_TITLE,
    template: `%s · ${PERSON_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: PERSON_NAME,
  // <link rel="author">: the page about the author.
  authors: [{ name: PERSON_NAME, url: `${SITE_URL}/about` }],
  creator: PERSON_NAME,
  publisher: PERSON_NAME,
  category: "technology",
  // src/app/favicon.ico is linked automatically (file convention).
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    siteName: PERSON_NAME,
    locale: "en_US",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    site: X_HANDLE,
    creator: X_HANDLE,
    images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
  },
  // Large image previews in search and Discover. Pages that set their own robots (noindex) replace this.
  robots: { index: true, follow: true, "max-image-preview": "large" },
  formatDetection: { telephone: false },
  ...(googleVerification || bingVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
        },
      }
    : {}),
};

/* Light only: one theme colour, and no dark scheme for the browser to apply. */
export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // No smooth scrolling on the page: a keyboard user who opens a link while a focus scroll is still
    // running would land the new page part-way down. Only the table of contents scrolls smoothly.
    <html lang="en-US">
      <head>
        <link rel="alternate" type="application/rss+xml" href="/blog/rss.xml" title="Jatin Madan: writing (RSS)" />
        {/* No Person.image until the site has a photo of the person: the social card is not one. */}
        <JsonLd data={getSiteGraph(SITE_URL)} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Navbar />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
        <AnalyticsProvider />
      </body>
    </html>
  );
}
