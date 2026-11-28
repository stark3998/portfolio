import type { Metadata, Viewport } from "next";
import { Archivo, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { JsonLd } from "@/components/JsonLd";
import { getSiteGraph } from "@/lib/structuredData";
import { OG_IMAGE } from "@/lib/seo";
import { PERSON_NAME, SITE_URL, X_HANDLE } from "@/lib/profile";

/* Self-hosted at build time by next/font: no request to Google at runtime. */
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
});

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
  authors: [{ name: PERSON_NAME, url: SITE_URL }],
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
    creator: X_HANDLE,
    images: [OG_IMAGE.url],
  },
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0b131e" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-US" className={`${archivo.variable} ${sourceSerif.variable}`}>
      <head>
        <link rel="alternate" type="application/rss+xml" href="/blog/rss.xml" title="Jatin Madan: writing (RSS)" />
        <JsonLd data={getSiteGraph(SITE_URL, `${SITE_URL}${OG_IMAGE.url}`)} />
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
