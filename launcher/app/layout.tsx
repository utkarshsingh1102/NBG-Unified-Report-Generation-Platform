import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NextBigGames · Suite",
  description: "Unified launcher for the NextBigGames report & market-radar apps.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
