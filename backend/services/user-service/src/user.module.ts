import { Module } from '@nestjs/common';
import { MongoUsersRepository, UsersRepository } from './users.repository';
import { MongoDatabase } from './mongo.database';
import { UsersController, UsersHealthController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController, UsersHealthController],
  providers: [
    UsersService,
    MongoDatabase,
    { provide: UsersRepository, useClass: MongoUsersRepository },
  ],
})
export class UserModule {}
