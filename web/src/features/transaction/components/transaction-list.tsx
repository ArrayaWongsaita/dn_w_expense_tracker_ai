import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { formatDate, formatSignedAmount } from '../format';
import type { Transaction } from '../types';
import { DeleteTransactionButton } from './delete-transaction-button';

// ทุกรายการของผู้ใช้ที่ login อยู่ เรียงใหม่สุดขึ้นก่อน (API เป็นคนกำหนดลำดับ)
// หมวดหมู่และบันทึกที่ยาวจะตัดขึ้นบรรทัดใหม่แทนที่จะดันหน้ากว้างออกไป
export function TransactionList({ items }: { items: Transaction[] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent>
          <p className="text-muted-foreground">ยังไม่มีรายการ</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <ul aria-label="รายการ" className="flex flex-col">
          {items.map((item, index) => (
            <li key={item.id} className="flex flex-col">
              {index > 0 && <Separator />}
              <div className="flex items-center gap-2 py-3">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm text-muted-foreground">
                    {formatDate(item.transactionDate)}
                  </span>
                  <span className="font-medium break-words">
                    {item.category}
                  </span>
                  {item.note && (
                    <span className="text-sm break-words text-muted-foreground">
                      {item.note}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    'shrink-0 font-medium tabular-nums',
                    item.type === 'INCOME'
                      ? 'text-success'
                      : 'text-destructive',
                  )}
                >
                  {formatSignedAmount(item)}
                </span>
                <DeleteTransactionButton id={item.id} />
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
