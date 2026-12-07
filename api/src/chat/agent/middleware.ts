// ---------- พาร์ท 9 ข้อ 1: ขออนุญาตก่อนเพิ่มรายการ ----------
// ผลที่ต้องได้: createMiddleware() คืน middleware ที่หยุดก่อน create_transaction
// จนผู้ใช้ตัดสินใจ และรับได้เฉพาะ approve กับ reject
// แนวทาง: ใช้ humanInTheLoopMiddleware โดยระบุ create_transaction ใน
// interruptOn และรับ allowedDecisions เป็น approve กับ reject (lesson 29)
// 👉 เขียนโค้ดตรงนี้

// ---------- พาร์ท 11 ข้อ 3: ขออนุญาตก่อนแก้และลบ ----------
// ผลที่ต้องได้: update_transaction และ delete_transaction ก็ถูกหยุดถามด้วย
// แนวทาง: เพิ่มสองชื่อใน interruptOn ของ middleware เดิม (lesson 35)
// 👉 เขียนโค้ดตรงนี้

// ---------- พาร์ท 12 ข้อ 1: จำกัดรอบของ model ----------
// ผลที่ต้องได้: agent เรียก model ได้ไม่เกิน 8 รอบต่อ turn แล้วจบ
// แนวทาง: modelCallLimitMiddleware ตั้ง runLimit เป็น 8 และ exitBehavior
// เป็น end แล้วเพิ่มใน array ที่ createMiddleware คืน (lesson 27, 28)
// 👉 เขียนโค้ดตรงนี้

export function createMiddleware() {
  return [];
}
