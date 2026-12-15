import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "BabyCove",
  title: {
    default: "BabyCove",
    template: "%s | BabyCove",
  },
  description:
    "A considered destination for baby care, skincare, beauty, and everyday essentials.",
  openGraph: {
    title: "BabyCove",
    description:
      "A considered destination for baby care, skincare, beauty, and everyday essentials.",
    siteName: "BabyCove",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
