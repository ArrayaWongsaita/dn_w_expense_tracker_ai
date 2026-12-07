import { Header } from '@/components/header/header';

// Pages for signed-in users: they share the header.
export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main>{children}</main>
    </>
  );
}
