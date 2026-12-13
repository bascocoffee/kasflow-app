import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KasFlow — Pencatatan Arus Kas & Hutang/Piutang",
  description:
    "Aplikasi keuangan mobile-first hybrid PostgreSQL (Supabase) + sinkronisasi real-time Google Sheets.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        {/* Responsif penuh: tampilan mobile-first di HP/tablet dan dashboard lebar dengan sidebar di desktop */}
        <div className="min-h-dvh w-full bg-slate-50">
          {children}
        </div>
      </body>
    </html>
  );
}
