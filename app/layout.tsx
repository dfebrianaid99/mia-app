import type { Metadata, Viewport } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap'
});

export const metadata: Metadata = {
  title: 'MIA — My Intelligent Assistant',
  description: 'Asisten teknis pribadi berbasis AI untuk perbaikan, perawatan, dan suku cadang.',
  manifest: '/manifest.json'
};

export const viewport: Viewport = {
  themeColor: '#EA580C',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={outfit.variable}>
      <body className={`${outfit.className} bg-[#F4F6F9] text-[#1E293B] antialiased`}>
        {children}
      </body>
    </html>
  );
}
