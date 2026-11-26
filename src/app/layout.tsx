import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { AppNav } from "@/components/AppNav";
import { AuthGate } from "@/components/AuthGate";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Chesshark",
  description: "Analyse your chess games, solve puzzles and learn openings.",
  appleWebApp: { capable: true, title: "Chesshark", statusBarStyle: "black-translucent" },
  icons: { apple: "/icon-180.png", icon: "/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#03203d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full font-sans text-[16px]">
        <AuthGate>
          <AppNav />
          <main className="min-h-dvh px-4 pb-28 md:pb-12 md:pl-[calc(5rem+2rem)] md:pr-8 lg:pl-[calc(15rem+3rem)] lg:pr-12">
            <div className="mx-auto w-full max-w-[1180px]">{children}</div>
          </main>
        </AuthGate>
        <ServiceWorker />
      </body>
    </html>
  );
}
