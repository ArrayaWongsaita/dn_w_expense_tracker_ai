import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { AppConfigService } from '../config/app-config.service.js';

// ความจำของ agent อยู่ในฐานข้อมูลของตัวเอง ตารางจึงไม่ปนกับตาราง Prisma
// ใช้ saver ตัวเดียวร่วมกันทุก agent โดย thread_id คือ id ของผู้ใช้
@Injectable()
export class ChatCheckpointer implements OnModuleInit, OnModuleDestroy {
  readonly saver: PostgresSaver;

  constructor(config: AppConfigService) {
    this.saver = PostgresSaver.fromConnString(config.langgraph.url);
  }

  // สร้างตาราง checkpoint ในการเริ่มครั้งแรก เรียกทุกครั้งได้อย่างปลอดภัย
  async onModuleInit(): Promise<void> {
    await this.saver.setup();
  }

  async onModuleDestroy(): Promise<void> {
    await this.saver.end();
  }
}
