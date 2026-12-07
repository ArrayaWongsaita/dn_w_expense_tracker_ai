import { Suspense } from 'react';
import { ChatConnection } from '@/features/chat/components/chat-connection';
import { ChatDock } from '@/features/chat/components/chat-dock';
import { TransactionSkeleton } from '@/features/transaction/components/transaction-skeleton';
import { TransactionView } from '@/features/transaction/components/transaction-view';

// โครงหน้าเป็น static ส่วนยอดรวม ฟอร์ม และแถวไหลเข้ามาอยู่หลัง Suspense ซึ่งเป็น
// ที่ที่อ่าน session แชทอยู่ข้าง ๆ กันบนจอกว้าง และอยู่ใน sheet บนจอแคบ
export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-3xl p-4 lg:max-w-6xl">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="min-w-0">
          <Suspense fallback={<TransactionSkeleton />}>
            <TransactionView />
          </Suspense>
        </div>
        <ChatDock />
      </div>
      {/* อยู่นอก tree ของ panel เอง: การเปิดหรือปิด sheet ต้องไม่ทำให้ socket หลุด */}
      <ChatConnection />
    </div>
  );
}
