import type { TransactionService } from '../../transaction/transaction.service.js';
import type { Transaction } from '../../transaction/transaction.types.js';

// tool ที่ agent ใช้ดู เพิ่ม แก้ และลบรายการของผู้ใช้ (เริ่มเขียนในพาร์ท 4)

// พาร์ท 5 ข้อ 1: transactionFields (zod) field ที่ใช้ตอนเพิ่มและแก้รายการ
// 👉 เขียนโค้ดตรงนี้

// ให้มาแล้ว: เลือกเฉพาะ field ที่ model ต้องใช้ แล้วแปลงเป็นค่าที่อ่านง่าย
// (amount เป็น Decimal และ transactionDate เป็น Date ซึ่ง JSON.stringify ได้ไม่สวย)
export function toToolData(transaction: Transaction) {
  return {
    id: transaction.id,
    type: transaction.type,
    amount: transaction.amount.toNumber(),
    category: transaction.category,
    note: transaction.note,
    transactionDate: transaction.transactionDate.toISOString().slice(0, 10),
  };
}

// สร้าง tool ทั้งหมดของผู้ใช้หนึ่งคน ทุก tool ใช้ userId ที่รับมาตรงนี้
// model จึงเห็นและแก้ได้เฉพาะรายการของผู้ใช้คนนี้
export function createTransactionTools(
  transactionService: TransactionService,
  userId: string,
) {
  // พาร์ท 4 ข้อ 1: list_transactions
  // พาร์ท 5 ข้อ 2: create_transaction
  // พาร์ท 6 ข้อ 1: update_transaction
  // พาร์ท 6 ข้อ 2: delete_transaction
  // 👉 เขียนโค้ดตรงนี้

  return [];
}
