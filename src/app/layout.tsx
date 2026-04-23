import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PocketSized",
  description: "A friendly, enterprise-style presentation playground with hierarchical docs and media-first pages."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
