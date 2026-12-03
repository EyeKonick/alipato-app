import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Every page is behind login and reads cookies, so routes may block on the session.
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Alipato Ops", template: "%s · Alipato Ops" },
  description: "Internal operations for Alipato Digital Growth & IT Solutions",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
