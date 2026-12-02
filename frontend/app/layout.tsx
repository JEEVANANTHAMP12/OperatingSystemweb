import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "OS Learn — Learn Operating Systems Completely - Free",
    template: "%s · OS Learn",
  },
  description:
    "A free, code-first course on operating systems: processes, scheduling, virtual memory, file systems, concurrency, networking, and security.",
  keywords: [
    "operating systems",
    "learn operating systems",
    "computer science",
    "kernel",
    "processes",
    "virtual memory",
    "file systems",
    "concurrency",
  ],
  authors: [{ name: "OS Learn" }],
  openGraph: {
    title: "OS Learn — Learn Operating Systems Completely - Free",
    description:
      "Six modules, zero paywalls. Learn how kernels, schedulers, memory, and file systems really work.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-svh font-sans antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
