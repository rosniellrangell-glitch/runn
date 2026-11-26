import type { Metadata, Viewport } from "next";
import { Archivo, Manrope } from "next/font/google";
import "./globals.css";

const display = Archivo({ variable: "--font-display", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const body = Manrope({ variable: "--font-body", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "RUNN — Entrenamiento y alimentación a tu medida", template: "%s · RUNN" },
  description: "Tu entrenador personal y tu guía de alimentación en el bolsillo: rutinas, menús de 7 días y seguimiento de progreso con estimaciones honestas.",
  applicationName: "RUNN",
};

export const viewport: Viewport = { themeColor: "#101112", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
