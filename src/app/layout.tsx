import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gertrude - Programme de Fidélité",
  description: "Gérez votre programme de fidélité Gertrude avec élégance",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-theme="light">
      <body className="antialiased">{children}</body>
    </html>
  );
}
