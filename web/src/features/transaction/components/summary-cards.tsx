import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatAmount } from '../format';
import type { TransactionSummary } from '../types';

// ยอดรวมสามก้อนเหนือฟอร์ม คำนวณโดย API ตัวเลขจึงแม่นยำ การ์ดใบเดียวมีสาม
// คอลัมน์: อยู่ข้างกันบนจอกว้าง เรียงลงมาบนจอแคบ ตามสเก็ตช์
export function SummaryCards({ summary }: { summary: TransactionSummary }) {
  const totals = [
    {
      label: 'รายรับ',
      amount: summary.totalIncome,
      className: 'text-success',
    },
    {
      label: 'รายจ่าย',
      amount: summary.totalExpense,
      className: 'text-destructive',
    },
    { label: 'คงเหลือ', amount: summary.balance, className: undefined },
  ];

  return (
    <Card>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {totals.map(({ label, amount, className }) => (
          <div key={label} className="flex flex-col gap-1">
            <CardDescription>{label}</CardDescription>
            <CardTitle className={cn('tabular-nums', className)}>
              {formatAmount(amount)}
            </CardTitle>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
