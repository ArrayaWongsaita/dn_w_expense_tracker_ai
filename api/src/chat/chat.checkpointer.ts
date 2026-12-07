import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { AppConfigService } from '../config/app-config.service.js';

// The agent's memory, in its own database so its tables never mix with the
// Prisma ones. One saver is shared by every agent; thread_id is the user id.
@Injectable()
export class ChatCheckpointer implements OnModuleInit, OnModuleDestroy {
  readonly saver: PostgresSaver;

  constructor(config: AppConfigService) {
    this.saver = PostgresSaver.fromConnString(config.langgraph.url);
  }

  // Creates the checkpoint tables on first start; safe to run every time.
  async onModuleInit(): Promise<void> {
    await this.saver.setup();
  }

  async onModuleDestroy(): Promise<void> {
    await this.saver.end();
  }
}
