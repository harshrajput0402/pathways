import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pathways Connect | Global career and education support",
  description:
    "Connect your education to a clearer international career path. Submit a request for career and education support.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
