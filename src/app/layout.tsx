import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import PrivyProvider from "@/providers/privy-provider";
import HowItWorksModal from "@/components/layout/how-it-works-modal";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Metric Exchange",
  description: "Trade bounded futures on corporate metrics and sports outcomes",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-black text-[#e6edf3] font-sans">
        <PrivyProvider>
          {children}
          <HowItWorksModal />
        </PrivyProvider>
      </body>
    </html>
  );
}
