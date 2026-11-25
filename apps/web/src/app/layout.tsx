import type { Metadata } from "next";
import { Geist_Mono, Montserrat } from "next/font/google";
import { ViewTransition } from "react";
import "./globals.css";
import { Providers } from "./providers";

const montserrat = Montserrat({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mix Bazar",
  description: "Monte sua cesta do seu jeito.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${montserrat.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>
          <ViewTransition default="page">{children}</ViewTransition>
        </Providers>
      </body>
    </html>
  );
}
