import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  variable: "--font-inter",
  src: [
    { path: "../assets/fonts/Inter-Regular.ttf", weight: "400 500" },
    { path: "../assets/fonts/Inter-SemiBold.ttf", weight: "600" },
    { path: "../assets/fonts/Inter-Bold.ttf", weight: "700" },
  ],
});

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
