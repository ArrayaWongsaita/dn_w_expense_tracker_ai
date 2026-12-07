import type { Metadata } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Sans_Thai } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

const ibmPlexSans = IBM_Plex_Sans({
  variable: '--font-ibm-plex-sans',
  subsets: ['latin'],
});

// IBM Plex Sans ไม่มีตัวอักษรไทย ข้อความไทยจึงตกไปใช้ฟอนต์นี้
const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  variable: '--font-ibm-plex-sans-thai',
  subsets: ['thai'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Expense Tracker',
};

// ใช้ prop type ตรง ๆ ไม่ใช้ LayoutProps ที่ generate มา เพราะ tsc ต้องผ่านก่อน
// การ build ครั้งแรกจะเขียน .next/types ลงไป
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="th"
      className={cn(
        ibmPlexSans.variable,
        ibmPlexSansThai.variable,
        'font-sans',
      )}
    >
      <body>
        {children}
        {/* ตัวเดียวทั้งแอป: component ไหนก็เรียก toast() ได้ */}
        <Toaster />
      </body>
    </html>
  );
}
