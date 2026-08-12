import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";
import { AppNav } from "@/components/nav/AppNav";
import { BottomNav } from "@/components/nav/BottomNav";
import { getSession } from "@/lib/session";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Mortgage Tracker",
  description: "Track shared mortgage contributions and rental properties",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();

  return (
    <html lang="en" className={geistSans.variable}>
      <body className="min-h-screen font-sans antialiased">
        <Providers user={user}>
          <AppNav />
          <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pb-10">{children}</main>
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
