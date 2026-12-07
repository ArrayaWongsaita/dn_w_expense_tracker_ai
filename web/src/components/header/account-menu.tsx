'use client';

import { ChevronDownIcon, LogOutIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { logoutAction } from '@/features/auth/actions/logout.action';
import { useChatStore } from '@/features/chat/store/chat.store';

// แทนปุ่มบัญชีระหว่างรอผู้ใช้โหลด: สูงเท่ากัน header จึงไม่ขยับตอนของจริงมาถึง
export function AccountMenuFallback() {
  return <Skeleton className="h-8 w-32" />;
}

// ปุ่มบัญชีทางขวาของ header และเมนูของมัน อีเมลเป็นสิ่งเดียวเกี่ยวกับผู้ใช้ที่
// แอปนี้แสดง มันจึงเป็น field เดียวที่ส่งเข้ามา
export function AccountMenu({ email }: { email: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function logout() {
    // ก่อนอย่างอื่นเลย: บัญชีถัดไปที่เปิดในแท็บนี้ต้องไม่เจอ socket, ข้อความ หรือ
    // คำขออนุมัติที่ค้างอยู่ของบัญชีก่อน
    useChatStore.getState().disconnect();

    startTransition(async () => {
      try {
        await logoutAction();
      } catch (error) {
        // ติดต่อเซิร์ฟเวอร์ Next.js ไม่ได้: cookie ยังอยู่ จึงค้างอยู่ที่หน้านี้
        console.error(error);
        return;
      }

      // อยู่ใน startTransition เพื่อให้ isPending คงอยู่จนกว่า /login จะ render เสร็จ
      startTransition(() => router.push('/login'));
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* min-w-0 และ shrink: ปุ่มเป็นตัวที่ยอมหดก่อน โลโก้จึงยังอยู่บรรทัดเดียว
            บนจอแคบ */}
        <Button
          variant="ghost"
          aria-label="บัญชีของคุณ"
          className="min-w-0 shrink"
        >
          <span className="max-w-24 truncate sm:max-w-40">{email}</span>
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          {/* ใช้อีเมลเป็นหัวข้อ เพราะไม่มีหน้าข้อมูลส่วนตัวให้เปิด */}
          <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
          <DropdownMenuItem disabled={isPending} onSelect={logout}>
            <LogOutIcon />
            ออกจากระบบ
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
