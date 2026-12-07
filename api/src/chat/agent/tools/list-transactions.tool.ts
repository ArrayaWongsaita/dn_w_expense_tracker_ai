// ---------- พาร์ท 6 ข้อ 2: tool ดูรายการ ----------
// ผลที่ต้องได้: createListTransactionsTool(transactionService) คืน tool ชื่อ
// list_transactions รับ from, to, type, category, limit (ไม่บังคับ) และคืน
// รายการของผู้ใช้เป็นข้อความ JSON เสมอ แม้รายการจะว่าง
// แนวทาง: tool(...) จาก langchain, transactionService.search,
// toTransactionDto (lesson 14, 25, 33)
// userId อ่านจาก runtime.context เท่านั้น ห้ามใส่ userId ใน schema ของ tool
// 👉 เขียนโค้ดตรงนี้

export {};
