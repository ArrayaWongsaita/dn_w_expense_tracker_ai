import { redirectIfUnauthenticated } from '@/lib/session-redirect';
import { getTransactions } from '../api/transaction.api';
import type { TransactionList as TransactionListData } from '../types';
import { SummaryCards } from './summary-cards';
import { TransactionForm } from './transaction-form';
import { TransactionList } from './transaction-list';

// รายการของผู้ใช้ที่ login อยู่: ยอดรวม ฟอร์ม แล้วก็ตัวแถว เพราะตัวนี้เป็นคนโหลด
// ข้อมูล จึง render อยู่หลัง Suspense
export async function TransactionView() {
  let data: TransactionListData;

  try {
    data = await getTransactions();
  } catch (error) {
    redirectIfUnauthenticated(error);
    throw error;
  }

  return (
    <div className="flex flex-col gap-4">
      <SummaryCards summary={data.summary} />
      <TransactionForm />
      <TransactionList items={data.items} />
    </div>
  );
}
