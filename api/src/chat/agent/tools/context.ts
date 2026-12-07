// ---------- พาร์ท 6 ข้อ 1: บอกว่า run นี้ทำเพื่อใคร ----------
// ผลที่ต้องได้: chatContextSchema เป็น zod object ที่มี userId เป็น string
// และ ChatContext เป็น type ของมัน
// แนวทาง: ใช้ z.object กำหนด userId เป็น z.string() แล้วใช้ z.infer
// (lesson 14, 25, 33)
// userId ต้องมาจาก runtime.context เท่านั้น ห้ามรับเป็น argument ของ tool
// เพราะ model เป็นคนเขียน argument เอง
// 👉 เขียนโค้ดตรงนี้

export {};
