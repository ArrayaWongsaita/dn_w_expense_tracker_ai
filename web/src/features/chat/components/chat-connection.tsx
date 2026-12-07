'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
import { useChatStore } from '../store/chat.store';

// เป็นเจ้าของอายุของ socket ในระดับหน้าเว็บ: mount ครั้งเดียว ได้การเชื่อมต่อ
// ครั้งเดียว มันไม่วาดอะไรเลย panel จึงเปิดปิดได้ และหน้า re-render ได้ โดยที่
// การเชื่อมต่อไม่หลุด
export function ChatConnection() {
  const router = useRouter();
  const connect = useChatStore((state) => state.connect);
  const disconnect = useChatStore((state) => state.disconnect);
  const dataVersion = useChatStore((state) => state.dataVersion);
  const [, startTransition] = useTransition();
  const refreshedVersion = useRef(dataVersion);

  useEffect(() => {
    connect();

    return () => disconnect();
  }, [connect, disconnect]);

  useEffect(() => {
    if (dataVersion === refreshedVersion.current) {
      return;
    }

    refreshedVersion.current = dataVersion;

    // agent เขียนแถวหนึ่งแล้ว: render Server Component ใหม่ รายการกับยอดรวมจะได้
    // ตามทัน ทำใน transition รายการเก่าจึงค้างอยู่จนกว่ารายการใหม่จะพร้อม ตามที่
    // conventions กำหนดให้ refresh หลังการแก้ข้อมูล
    startTransition(() => router.refresh());
  }, [dataVersion, router, startTransition]);

  return null;
}
