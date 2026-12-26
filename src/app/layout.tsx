import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OptaReach AI Campaign Message Template Demo",
  description: "Inspect campaign records and generate a message template through the OptaReach API, with a server-side credential boundary.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
