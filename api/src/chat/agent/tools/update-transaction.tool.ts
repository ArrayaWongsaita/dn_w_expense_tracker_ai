// ---------- พาร์ท 11 ข้อ 1: tool แก้รายการ ----------
// ผลที่ต้องได้: createUpdateTransactionTool(transactionService) คืน tool ชื่อ
// update_transaction รับ id กับช่องที่จะแก้ ตรวจ id และตรวจค่าที่แก้ด้วย
// createTransactionSchema แบบ partial แล้วคืนรายการที่แก้เป็น JSON
// แนวทาง: tool(...), transactionIdParamsSchema, createTransactionSchema แบบ partial,
// transactionService.update, toTransactionDto และ validationText จาก messages.ts
// (lesson 35)
// userId อ่านจาก runtime.context เท่านั้น
// 👉 เขียนโค้ดตรงนี้

export {};
