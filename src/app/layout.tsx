import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "EASYGO | Tu opinión, al instante.",
  description: "Retroalimentación estudiantil en tiempo real.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#021F67", width: "device-width", initialScale: 1, maximumScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
