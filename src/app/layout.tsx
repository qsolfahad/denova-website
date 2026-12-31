import type { Metadata, Viewport } from "next";
import "@fontsource/caudex/400.css";
import "@fontsource/caudex/700.css";
import "@fontsource-variable/jost/wght.css";
import "./globals.css";
import { LabelShapeDefs } from "@/components/brand";
import { AuthProvider } from "@/components/providers";
import { siteDescription, siteUrl } from "@/data/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "DENOVA | Extrait de parfum, made to be remembered", template: "%s | DENOVA" },
  description: siteDescription,
  applicationName: "DENOVA",
  openGraph: {
    type: "website",
    siteName: "DENOVA",
    locale: "en_PK",
    title: "DENOVA | A scent that defines you",
    description: siteDescription,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "The four DENOVA perfumes side by side" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <LabelShapeDefs />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
