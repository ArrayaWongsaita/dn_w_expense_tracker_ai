import { Injectable } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';

// ไฟล์นี้คือ "ผู้ช่วย" ที่ตอบแชท ChatGateway เรียกเมธอดในคลาสนี้ทั้งหมด
// ตอนเริ่มต้นยังไม่มี AI: reply แค่พิมพ์ข้อความของผู้ใช้กลับไปทีละตัวอักษร
// งานของคุณคือค่อย ๆ เปลี่ยนให้เป็น LangChain agent (ดู docs/lab/)

// พาร์ท 2 ข้อ 1: ฟังก์ชัน systemPrompt(today) และ today()
// 👉 เขียนโค้ดตรงนี้

// พาร์ท 7 ข้อ 1: approvalMiddleware (humanInTheLoopMiddleware)
// 👉 เขียนโค้ดตรงนี้

@Injectable()
export class ChatAgentService {
  // พาร์ท 1 ข้อ 1: field model และ constructor ที่สร้าง ChatOpenAI
  // พาร์ท 3 ข้อ 1: field checkpointer
  // พาร์ท 4 ข้อ 2: รับ TransactionService ใน constructor
  // 👉 เขียนโค้ดตรงนี้

  // พาร์ท 3 ข้อ 5: onModuleInit / onModuleDestroy ของ checkpointer
  // 👉 เขียนโค้ดตรงนี้

  // ผู้ใช้ส่งข้อความ: คืนคำตอบทีละส่วน ทุกครั้งที่ yield
  // ChatGateway จะส่งส่วนนั้นให้หน้าเว็บทันที (event "message:chunk")
  async *reply(userId: string, text: string): AsyncGenerator<string> {
    // พาร์ท 1 ข้อ 2: ให้ model ตอบแทนโค้ด echo ด้านล่าง
    // พาร์ท 2 ข้อ 3: เปลี่ยนเป็น stream จาก agent
    // พาร์ท 3 ข้อ 3: ส่ง thread_id ของผู้ใช้ไปด้วย
    // พาร์ท 7 ข้อ 2: ย้ายโค้ด stream ไปไว้ในเมธอด run แล้วเรียกจากตรงนี้
    // 👉 เขียนโค้ดตรงนี้
    for (const char of `คุณพิมพ์ว่า: ${text}`) {
      await sleep(30);
      yield char;
    }
  }

  // ผู้ใช้กดปุ่มอนุญาต (approved = true) หรือไม่อนุญาต (false)
  // ระบบเรียกเมธอดนี้เฉพาะตอนที่ pendingApproval ไม่ใช่ null
  async *resume(userId: string, approved: boolean): AsyncGenerator<string> {
    // พาร์ท 7 ข้อ 4: ทำงานต่อจากจุดที่ agent หยุดรอ
    // 👉 เขียนโค้ดตรงนี้
  }

  // ข้อความของสิ่งที่ agent รอให้ผู้ใช้อนุญาต (แสดงบนการ์ดในหน้าเว็บ)
  // คืน null ถ้าไม่มีอะไรรออยู่
  async pendingApproval(userId: string): Promise<string[] | null> {
    // พาร์ท 7 ข้อ 3: อ่านคำขออนุญาตจาก state ของ agent
    // 👉 เขียนโค้ดตรงนี้
    return null;
  }

  // ผู้ใช้กด "เริ่มแชทใหม่"
  async reset(userId: string): Promise<void> {
    // พาร์ท 3 ข้อ 4: ลบประวัติแชทของผู้ใช้คนนี้
    // 👉 เขียนโค้ดตรงนี้
  }

  // พาร์ท 2 ข้อ 2: เมธอด buildAgent() สร้าง agent ด้วย createAgent
  // พาร์ท 3 ข้อ 3: เมธอด runConfig(userId)
  // พาร์ท 7 ข้อ 2: เมธอด run(userId, input)
  // พาร์ท 8 ข้อ 1: รับ EventEmitter2 ใน constructor
  // พาร์ท 8 ข้อ 2: เมธอด notifyChanges(userId) สร้าง middleware ด้วย createMiddleware
  // 👉 เขียนโค้ดตรงนี้
}
