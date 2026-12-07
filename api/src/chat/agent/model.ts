// ---------- พาร์ท 1 ข้อ 1: ต่อ model เข้ากับผู้ให้บริการ ----------
// ผลที่ต้องได้: createModel(config) คืน ChatOpenAI ที่ใช้ค่า API_KEY, BASE_URL
// และ LLM_MODEL จาก config.llm และตอบแบบคงที่ (temperature 0)
// แนวทาง: สร้าง ChatOpenAI โดยเอา model, apiKey และ configuration.baseURL
// จาก config.llm แล้วตั้ง temperature เป็น 0 (lesson 08, 11)
// 👉 เขียนโค้ดตรงนี้

// ---------- พาร์ท 12 ข้อ 3: จำกัดเวลาและจำนวนครั้งที่ลองใหม่ ----------
// ผลที่ต้องได้: คำขอที่ค้างหรือต่อไม่ติดล้มเหลวเร็ว ไม่ค้างรอไม่จำกัด
// แนวทาง: ใส่ maxRetries และ timeout ใน ChatOpenAI (lesson 27, 28)
// 👉 เขียนโค้ดตรงนี้

export {};
