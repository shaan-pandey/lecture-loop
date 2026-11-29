import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lecture Loop",
  description: "Turn spoken classroom lectures into notes. Ask doubts and revise by voice, in your own language.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6c4cf1",
};

// Baloo 2 + its Bengali/Tamil/Telugu siblings keep Hinglish and Indian scripts in one rounded family.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Baloo+Da+2:wght@600;800&family=Baloo+Thambi+2:wght@600;800&family=Baloo+Tammudu+2:wght@600;800&family=Nunito:wght@500;600;700;800;900&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
