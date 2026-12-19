import { Providers } from './providers';
import { ToastProvider } from '@/context/ToastContext';
import PageLayout from '@/components/PageLayout';
import localFont from 'next/font/local';
import { Analytics } from "@vercel/analytics/next";

import "./globals.css";

// Fonts are bundled in src/fonts so the build never needs to reach Google Fonts.
const inter = localFont({ src: '../fonts/inter-latin-wght-normal.woff2', variable: '--font-inter', display: 'swap', weight: '100 900' });
const display = localFont({ src: '../fonts/bricolage-grotesque-latin-wght-normal.woff2', variable: '--font-bricolage', display: 'swap', weight: '200 800' });

import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://kauchy.com'),
  title: {
    default: "Kauchy",
    template: "%s | Kauchy"
  },
  description: "Your business deserves more than 'DM to order.' Welcome to Kauchy. Scroll the feed, chat with friends, and trade securely.",
  keywords: ["kauchy", "online marketplace", "buy and sell", "social commerce", "shop from local vendors", "student marketplace", "campus buy and sell"],
  openGraph: {
    title: "Kauchy",
    description: "Your business deserves more than 'DM to order.' Welcome to Kauchy. Scroll the feed, chat with friends, and trade securely.",
    url: "https://kauchy.com",
    siteName: "Kauchy",
    images: [
      {
        url: "/lightmodelogo.png",
        width: 800,
        height: 600,
        alt: "Kauchy Logo"
      }
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kauchy",
    description: "Your business deserves more than 'DM to order.' Welcome to Kauchy. Scroll the feed, chat with friends, and trade securely.",
    images: ["/lightmodelogo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://kauchy.com',
  },
  manifest: '/manifest.webmanifest',
  icons: {
    apple: '/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Kauchy',
    statusBarStyle: 'default',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/lightmodelogo.png" type="image/png" />
      </head>
      <body className={`${inter.variable} ${display.variable} font-sans`}>
        <ToastProvider>
          <Providers>
            <PageLayout>
              {children}
            </PageLayout>
          </Providers>
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}
