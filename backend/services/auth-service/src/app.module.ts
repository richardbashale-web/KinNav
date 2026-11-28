import { Module } from '@nestjs/common';
import { AuthController } from './auth/auth.controller';
import { AuthRepository, MongoAuthRepository } from './auth/auth.repository';
import { AuthService } from './auth/auth.service';
import { MongoDatabase } from './mongo.database';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    MongoDatabase,
    { provide: AuthRepository, useClass: MongoAuthRepository },
  ],
})
export class AppModule {}
