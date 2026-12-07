// ---------- พาร์ท 8 ข้อ 1: tool เพิ่มรายการ ----------
// ผลที่ต้องได้: createCreateTransactionTool(transactionService) คืน tool ชื่อ
// create_transaction รับ type, amount, category, note, transactionDate
// ตรวจค่าด้วย createTransactionSchema ก่อน แล้วคืนรายการที่สร้างเป็น JSON
// แนวทาง: tool(...), createTransactionSchema.safeParse, transactionService.create,
// toTransactionDto และ validationText จาก messages.ts (lesson 33, 34)
// userId อ่านจาก runtime.context เท่านั้น
// 👉 เขียนโค้ดตรงนี้

export {};
