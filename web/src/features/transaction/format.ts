import type { Transaction } from './types';

const amountFormat = new Intl.NumberFormat('th-TH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// เช่น "30,000.00" th-TH คั่นหลักพันด้วย comma และใช้จุดเป็นทศนิยม
export function formatAmount(amount: number): string {
  return amountFormat.format(amount);
}

// จำนวนเงินพร้อมเครื่องหมายตามชนิด เช่น "+30,000.00" หรือ "-60.00"
export function formatSignedAmount({
  type,
  amount,
}: Pick<Transaction, 'type' | 'amount'>): string {
  const sign = type === 'INCOME' ? '+' : '-';

  return `${sign}${formatAmount(amount)}`;
}

const dateFormat = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  // API ส่งมาเป็นวัน ไม่ใช่เวลาชัดเจน อ่านเป็นเที่ยงคืน UTC วันที่จึงไม่ถอยไป
  // หนึ่งวันสำหรับผู้ใช้ที่อยู่ทางตะวันตกของ UTC
  timeZone: 'UTC',
});

// เช่น "7 ธ.ค. 2569": th-TH นับปีเป็นพุทธศักราช
export function formatDate(transactionDate: string): string {
  return dateFormat.format(new Date(`${transactionDate}T00:00:00Z`));
}
