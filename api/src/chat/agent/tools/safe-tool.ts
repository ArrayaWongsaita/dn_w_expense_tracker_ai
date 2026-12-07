// ---------- พาร์ท 12 ข้อ 2: กัน error ภายในไม่ให้ถึง model ----------
// ผลที่ต้องได้: ฟังก์ชัน safeTool รับ handler, fields และ failureText แล้ว
// คืน tool ที่เมื่อ handler throw จะ log แค่ชื่อ tool กับชนิดของ error และ
// คืน failureText ผู้ใช้และ model ต้องไม่เห็น error.message หรือ stack
// แนวทาง: tool(...) จาก langchain, try/catch, Logger ของ NestJS แล้วเปลี่ยน
// tool ทั้งห้า (list, summarize, create, update, delete) ให้ใช้ safeTool
// failureText ใช้ค่าคงที่จาก messages.ts (lesson 27, 28)
// 👉 เขียนโค้ดตรงนี้

export {};
