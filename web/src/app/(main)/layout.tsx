import { Header } from '@/components/header/header';

// หน้าของผู้ใช้ที่ login แล้ว: ใช้ header ร่วมกัน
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
