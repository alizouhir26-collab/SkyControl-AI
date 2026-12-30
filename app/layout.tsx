import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "SkyControl Cabin — équipage de cabine pour MSFS 2024",
  description: "Cabine virtuelle pour Microsoft Flight Simulator 2024 : annonces, passagers, écrans de porte, carte IFE et débrief de vol.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
