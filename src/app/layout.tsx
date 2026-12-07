import type { Metadata } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Sans_Thai } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

const ibmPlexSans = IBM_Plex_Sans({
  variable: '--font-ibm-plex-sans',
  subsets: ['latin'],
});

// IBM Plex Sans has no Thai glyphs, so Thai text falls through to this font.
const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  variable: '--font-ibm-plex-sans-thai',
  subsets: ['thai'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Expense Tracker',
};

// Plain prop types, not the generated LayoutProps: tsc must pass before the
// first build has written .next/types.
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
        {/* One for the whole app: any component can call toast(). */}
        <Toaster />
      </body>
    </html>
  );
}
