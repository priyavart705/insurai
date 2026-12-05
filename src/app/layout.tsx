import type { Metadata } from "next";
import { Suspense } from "react";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { Tour } from "@/components/Tour";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "InsurAI · ACKO",
  description: "Cover for a chatbot promise the brand did not make.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrument.variable} ${jetbrains.variable} h-full`}>
      <body className="min-h-full antialiased">
        <div className="sky" />
        <div className="relative">{children}</div>
        <Suspense fallback={null}>
          <Tour />
        </Suspense>
      </body>
    </html>
  );
}
