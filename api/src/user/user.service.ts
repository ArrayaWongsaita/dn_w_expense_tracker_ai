import { Injectable } from '@nestjs/common';
import { HashService } from '../hash/hash.service.js';
import { UserRepository } from './user.repository.js';
import type { User, UserCredentials } from './user.types.js';

export interface CreateUserInput {
  email: string;
  password: string;
}

@Injectable()
export class UserService {
  constructor(
    private readonly hashService: HashService,
    private readonly userRepository: UserRepository,
  ) {}

  async create(input: CreateUserInput): Promise<User> {
    const passwordHash = await this.hashService.hash(input.password);

    return this.userRepository.create({ email: input.email, passwordHash });
  }

  findById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.userRepository.findCredentialsByEmail(email);
  }
}
