import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/presentation/components/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rifa Simple — Control de Tickets y Sorteos",
  description:
    "Plataforma mobile-first para gestionar rifas solidarias, control de tickets vendidos, consulta pública, impresión y ruleta de sorteo.",
  applicationName: "Rifa Simple",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Rifa Simple",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#4338ca",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
