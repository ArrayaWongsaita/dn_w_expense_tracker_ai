export type TransactionType = 'INCOME' | 'EXPENSE';

// รายการในรูปที่ API คืนมา วันที่และ timestamp เดินทางมาเป็น string ผ่าน JSON
export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string | null;
  // 'YYYY-MM-DD': เป็นวัน ไม่มีเวลาและไม่มี time zone
  transactionDate: string;
  createdAt: string;
}

// ยอดรวมของทุกรายการที่ผู้ใช้มี คำนวณโดย API ด้วยเลขทศนิยม (decimal)
export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface TransactionList {
  items: Transaction[];
  summary: TransactionSummary;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  // ไม่ส่งไปเลยเมื่อผู้ใช้ไม่ได้พิมพ์อะไร
  note?: string;
  transactionDate: string;
}
