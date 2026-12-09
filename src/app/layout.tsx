import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import BrandingProvider from '@/components/layout/BrandingContext';
import { getBranding } from '@/lib/branding';
import type { CSSProperties } from 'react';

const nexaFont = localFont({
  src: [
    { path: './fonts/BeVietnamPro-Regular.ttf', weight: '400' },
    { path: './fonts/BeVietnamPro-Medium.ttf', weight: '500' },
    { path: './fonts/BeVietnamPro-SemiBold.ttf', weight: '600' },
    { path: './fonts/BeVietnamPro-Bold.ttf', weight: '700' },
  ],
  display: 'swap',
  variable: '--font-nexa',
});

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  return { title: { default: branding.name + ' · Quản lý tài sản IT', template: '%s | ' + branding.name }, description: 'Hệ thống quản lý tài sản công nghệ thông tin' };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const branding = await getBranding();
  return (
    <html lang="vi" className={nexaFont.variable} style={{ '--nexa-primary': branding.color } as CSSProperties}>
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <BrandingProvider branding={branding}>{children}</BrandingProvider>
      </body>
    </html>
  );
}
