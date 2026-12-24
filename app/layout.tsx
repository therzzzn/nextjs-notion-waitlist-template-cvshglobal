import "./globals.css";
import type { Metadata } from "next";
import { Roboto, Roboto_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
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
