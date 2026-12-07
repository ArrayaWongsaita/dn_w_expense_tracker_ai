import { Injectable } from '@nestjs/common';
import { isUniqueConstraintError } from '../persistence/prisma-error.js';
import { PrismaService } from '../persistence/prisma.service.js';
import { EmailAlreadyExistsError } from './user.errors.js';
import type { CreateUserData, User, UserCredentials } from './user.types.js';

// ระบุไว้ชัดเจน passwordHash จึงไม่ถูกเลือกโดยค่าเริ่มต้น
const userSelect = {
  id: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateUserData): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: { email: data.email, passwordHash: data.passwordHash },
        select: userSelect,
      });
    } catch (error) {
      // อีเมลเป็นคอลัมน์ unique เดียวที่นี่ นอกเหนือจาก id ที่ generate ขึ้นมา
      if (isUniqueConstraintError(error)) {
        throw new EmailAlreadyExistsError({ cause: error });
      }
      throw error;
    }
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: userSelect,
    });
  }

  findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { ...userSelect, passwordHash: true },
    });
  }
}
