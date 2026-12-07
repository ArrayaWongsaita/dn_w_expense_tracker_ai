import Link from 'next/link';
import { Logo } from '@/components/logo';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <Link href="/">
        <Logo className="text-3xl" />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
