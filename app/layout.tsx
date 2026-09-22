import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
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

const googleAnalyticsId = "G-GHHXL4Y5K7";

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
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${googleAnalyticsId}');
          `}
        </Script>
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
