import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: { default: "FMISB", template: "%s · FMISB" },
  description: "Fondo Monetario de Inversiones Sánchez Barón",
  appleWebApp: { capable: true, title: "FMISB", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0F6B57",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body className={`${plex.variable} ${plexMono.variable} ${grotesk.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
