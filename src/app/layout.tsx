import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Otel360 | Akıllı Otel Operasyonları",
  description: "Adisyon, stok, resepsiyon, dijital anahtar ve otopark operasyonlarını birleştiren yerel demo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
