import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "BabyCove",
  title: {
    default: "BabyCove Nepal",
    template: "%s | BabyCove",
  },
  description:
    "Baby care, skincare, beauty, and everyday essentials in Nepal. Shop in NPR with Cash on Delivery to configured delivery areas.",
  openGraph: {
    title: "BabyCove Nepal",
    description:
      "Baby care, skincare, beauty, and everyday essentials in Nepal. Shop in NPR with Cash on Delivery to configured delivery areas.",
    siteName: "BabyCove",
    locale: "en_NP",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-NP">
      <body>{children}</body>
    </html>
  );
}
