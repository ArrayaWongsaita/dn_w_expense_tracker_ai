import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { getCurrentUser } from '@/features/auth/current-user';
import { AccountMenu, AccountMenuFallback } from './account-menu';

// ตัวนี้อ่าน session จึงอยู่หลัง Suspense: ส่วนที่เหลือของ header ยังอยู่ใน
// static shell และขึ้นให้เห็นทันที
async function CurrentAccountMenu() {
  const user = await getCurrentUser();

  // เลือก field เอาไว้ตรงนี้ เพราะ user ทั้งก้อนต้องไม่ไปถึง Client Component
  return <AccountMenu email={user.email} />;
}

// แถบด้านบนของทุกหน้าที่ต้อง login: ชื่อแอปอยู่ซ้าย เมนูบัญชีอยู่ขวา ที่นี่แสดง
// เฉพาะสิ่งที่มีอยู่จริง ส่วนอย่างอื่นมาพร้อม feature ของมัน
export function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center justify-between gap-2 bg-card px-4 shadow-sm">
      <Link
        href="/"
        aria-label="Expense Tracker หน้าหลัก"
        className="shrink-0 whitespace-nowrap"
      >
        <Logo className="text-2xl" />
      </Link>
      <Suspense fallback={<AccountMenuFallback />}>
        <CurrentAccountMenu />
      </Suspense>
    </header>
  );
}
