import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mise AI",
  description: "Helping kitchens waste less and earn more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
