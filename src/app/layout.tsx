import type { Metadata } from "next";
import { Archivo, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getPersonSchema, getWebsiteSchema } from "@/lib/structuredData";
import Script from "next/script";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { JsonLd } from "@/components/JsonLd";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://jatinmadan.com";
const ogImageUrl = `${baseUrl}/og-image.png`;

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

export const metadata: Metadata = {
  title: "Jatin Madan — Engineering Manager 2 | Enterprise AI Program Architect",
  description:
    "Portfolio of Jatin Madan — Engineering Manager 2 and Enterprise AI Program Architect specializing in Microsoft Entra, enterprise AI security governance, hybrid identity, and Azure security architecture.",
  keywords: [
    "Azure",
    "Cloud Security",
    "Entra ID",
    "External ID",
    "Identity Modernization",
    "Azure Policy",
    "Copilot Studio",
    "Microsoft Foundry",
    "Purview",
    "Agentic AI",
    "Microsoft Certified",
    "DevSecOps",
    "MFA",
  ],
  metadataBase: new URL(baseUrl),
  authors: [{ name: "Jatin Madan", url: baseUrl }],
  category: "technology",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    title: "Jatin Madan — Engineering Manager 2 | Enterprise AI Program Architect",
    description:
      "Portfolio of Jatin Madan — Engineering Manager 2 and Enterprise AI Program Architect specializing in Microsoft Entra, enterprise AI security governance, hybrid identity, and Azure security architecture.",
    url: baseUrl,
    siteName: "Jatin Madan",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: "Jatin Madan — Engineering Manager 2 | Enterprise AI Program Architect",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Jatin Madan — Engineering Manager 2 | Enterprise AI Program Architect",
    description:
      "Portfolio of Jatin Madan — Engineering Manager 2 and Enterprise AI Program Architect specializing in Microsoft Entra, enterprise AI security governance, hybrid identity, and Azure security architecture.",
    creator: "@jatinmadan",
    images: [ogImageUrl],
  },
  creator: "Jatin Madan",
  formatDetection: {
    email: true,
    address: true,
    telephone: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const personSchema = getPersonSchema(baseUrl, ogImageUrl);
  const websiteSchema = getWebsiteSchema(baseUrl);

  return (
    <html lang="en-US" className={`${archivo.variable} ${sourceSerif.variable}`}>
      <head>
        <meta name="theme-color" content="#13233b" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="alternate" type="application/rss+xml" href="/blog/rss.xml" title="Jatin Madan - Blog RSS Feed" />
        <JsonLd data={personSchema} />
        <JsonLd data={websiteSchema} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID && (
          <Script
            id="clarity-script"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                })(window, document, "clarity", "script", "${process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID}");
              `,
            }}
          />
        )}
        <AnalyticsProvider />
        <Navbar />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
