// ---------- พาร์ท 4 ข้อ 1: เก็บความจำในหน่วยความจำ ----------
// ผลที่ต้องได้: createCheckpointer() คืน MemorySaver ใหม่หนึ่งตัว
// ใช้เก็บประวัติระหว่างที่ API ยังเปิดอยู่
// แนวทาง: ใช้ MemorySaver จาก @langchain/langgraph (lesson 21, 22)
// 👉 เขียนโค้ดตรงนี้

// ---------- พาร์ท 5 ข้อ 1: เก็บความจำลง PostgreSQL ----------
// ผลที่ต้องได้: createCheckpointer(config) คืน PostgresSaver ที่ต่อกับ
// config.langgraph.url และใช้ร่วมกันทุกผู้ใช้
// แนวทาง: สร้าง PostgresSaver จาก connection string ใน config.langgraph.url
// (lesson 23, 24)
// 👉 เขียนโค้ดตรงนี้

export {};
