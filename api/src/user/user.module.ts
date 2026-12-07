import { Module } from '@nestjs/common';
import { HashModule } from '../hash/hash.module.js';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { UserRepository } from './user.repository.js';
import { UserService } from './user.service.js';

@Module({
  imports: [HashModule, PersistenceModule],
  providers: [UserService, UserRepository],
  exports: [UserService],
})
export class UserModule {}
