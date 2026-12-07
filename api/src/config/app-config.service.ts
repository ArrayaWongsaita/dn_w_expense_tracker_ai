import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.schema.js';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  get database() {
    return {
      url: this.configService.get('DATABASE_URL', { infer: true }),
    };
  }

  get jwt() {
    return {
      secret: this.configService.get('JWT_SECRET', { infer: true }),
      expiresInSeconds: this.configService.get('JWT_EXPIRES_IN_SECONDS', {
        infer: true,
      }),
    };
  }

  get llm() {
    return {
      apiKey: this.configService.get('API_KEY', { infer: true }),
      baseUrl: this.configService.get('BASE_URL', { infer: true }),
      model: this.configService.get('LLM_MODEL', { infer: true }),
    };
  }

  get langgraph() {
    return {
      url: this.configService.get('LANGGRAPH_DATABASE_URL', { infer: true }),
    };
  }

  get web() {
    return {
      origin: this.configService.get('WEB_ORIGIN', { infer: true }),
    };
  }
}
