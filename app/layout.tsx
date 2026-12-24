import "./globals.css";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";

// Self-hosted variable fonts (latin subset). These are the same font files
// next/font/google downloaded at build time, vendored so that `next build`
// needs no live access to Google Fonts — Google occasionally serves a legacy
// CSS variant that Next 14 cannot parse, which made Docker/CI builds flaky.
// Weights 400/500/700 are declared discretely, exactly as before.
const roboto = localFont({
  src: [
    {
      path: "./fonts/roboto-latin-variable.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/roboto-latin-variable.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/roboto-latin-variable.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-roboto",
  display: "swap",
});

const robotoMono = localFont({
  src: [
    {
      path: "./fonts/roboto-mono-latin-variable.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/roboto-mono-latin-variable.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/roboto-mono-latin-variable.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-roboto-mono",
  display: "swap",
});

const description =
  "CVSH MAG is a curated lens of art, music, fashion, and culture. Join the waitlist for first access when the magazine launches.";

export const metadata: Metadata = {
  metadataBase: new URL("https://cvshmag.com"),
  title: {
    default: "CVSH MAG — Coming Soon",
    template: "%s — CVSH MAG",
  },
  description,
  applicationName: "CVSH MAG",
  openGraph: {
    type: "website",
    url: "https://cvshmag.com/",
    siteName: "CVSH MAG",
    title: "CVSH MAG — Coming Soon",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "CVSH MAG — Coming Soon",
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${roboto.variable} ${robotoMono.variable}`}
      suppressHydrationWarning>
      <body className="min-h-screen bg-black font-mono text-white antialiased">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
