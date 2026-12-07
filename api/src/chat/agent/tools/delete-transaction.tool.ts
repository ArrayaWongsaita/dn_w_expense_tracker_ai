// ---------- พาร์ท 11 ข้อ 2: tool ลบรายการ ----------
// ผลที่ต้องได้: createDeleteTransactionTool(transactionService) คืน tool ชื่อ
// delete_transaction รับ id ตรวจรูปแบบ id แล้วลบรายการของผู้ใช้
// แนวทาง: tool(...), transactionIdParamsSchema, transactionService.delete
// และ NOT_FOUND_TEXT จาก messages.ts (lesson 35)
// userId อ่านจาก runtime.context เท่านั้น
// 👉 เขียนโค้ดตรงนี้

export {};
