import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkyControl Cabin — équipage IA pour MSFS 2024",
  description: "Cabine virtuelle pour Microsoft Flight Simulator 2024 : annonces, passagers, services et dialogue avec l'équipage.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
