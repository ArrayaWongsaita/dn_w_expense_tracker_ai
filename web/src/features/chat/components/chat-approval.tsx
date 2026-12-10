'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useChatStore } from '../store/chat.store';

// การ์ดขออนุญาต แสดงเมื่อ agent จะเพิ่ม แก้ หรือลบรายการ
// ข้อความแต่ละบรรทัด API เขียนมาให้แล้ว
export function ChatApproval() {
  const approval = useChatStore((state) => state.approval);
  const decide = useChatStore((state) => state.decide);

  if (!approval) {
    return null;
  }

  return (
    <Card className="gap-2 p-3 text-sm">
      <p className="font-medium">ผู้ช่วยขออนุญาต</p>
      <ul className="list-disc pl-5">
        {approval.map((text, index) => (
          <li key={index}>{text}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => decide(true)}>
          อนุญาต
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => decide(false)}
        >
          ไม่อนุญาต
        </Button>
      </div>
    </Card>
  );
}
