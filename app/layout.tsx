import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800']
});

export const metadata: Metadata = {
  title: 'MIA — My Intelligent Assistant',
  description: 'Asisten teknis pribadi berbasis AI untuk perbaikan, perawatan, dan suku cadang.',
  manifest: '/manifest.json'
};

export const viewport: Viewport = {
  themeColor: '#F97316',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${plusJakarta.className} antialiased`}>{children}</body>
    </html>
  );
}
