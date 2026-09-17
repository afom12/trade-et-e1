import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ImpersonationStopButton } from "@/components/impersonation-stop-button";
import { ImpersonationToastHydrator } from "@/components/impersonation-toast-hydrator";
import { Toaster } from "@/components/ui/toaster";
import { DeferredWhatsAppButton } from "@/components/deferred-whatsapp-button";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Trade Ethiopia — Modern Trade Platform",
  description: "The modern platform for managing trade, commerce, and business operations across Ethiopia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <ImpersonationToastHydrator />
          <ImpersonationStopButton />
          {children}
          <DeferredWhatsAppButton />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
