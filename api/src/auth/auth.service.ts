import { randomUUID } from 'node:crypto';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { HashService } from '../hash/hash.service.js';
import { TokenService } from '../token/token.service.js';
import { UserService } from '../user/user.service.js';
import type { User } from '../user/user.types.js';
import { InvalidCredentialsError } from './auth.errors.js';
import type { LoginResult } from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyHash: string;

  constructor(
    private readonly userService: UserService,
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await this.hashService.hash(randomUUID());
  }

  register(dto: RegisterDto): Promise<User> {
    return this.userService.create(dto);
  }

  async login(dto: LoginDto): Promise<LoginResult> {
    const user = await this.verifyCredentials(dto.email, dto.password);
    const accessToken = await this.tokenService.signAccessToken(user.id);

    return { accessToken };
  }

  private async verifyCredentials(
    email: string,
    password: string,
  ): Promise<User> {
    const found = await this.userService.findCredentialsByEmail(email);

    // Verify even when no user is found, so the response time doesn't reveal
    // which emails are registered.
    const valid = await this.hashService.verify(
      found?.passwordHash ?? this.dummyHash,
      password,
    );

    if (!found || !valid) {
      throw new InvalidCredentialsError();
    }

    return found;
  }
}
