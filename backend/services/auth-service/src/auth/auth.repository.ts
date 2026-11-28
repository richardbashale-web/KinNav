import { Injectable, OnModuleInit } from '@nestjs/common';
import { Collection, Document } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { MongoDatabase } from '../mongo.database';

export interface AuthUser extends Document {
  id: string;
  auth_type: 'anonymous' | 'email';
  device_uuid?: string;
  email?: string;
  display_name?: string;
  password_hash?: string;
}

export abstract class AuthRepository {
  abstract createAnonymous(deviceUuid: string): Promise<AuthUser>;
  abstract createEmail(user: AuthUser): Promise<AuthUser>;
  abstract findByEmail(email: string): Promise<AuthUser | null>;
  abstract findById(id: string): Promise<AuthUser | null>;
}

@Injectable()
export class MongoAuthRepository extends AuthRepository implements OnModuleInit {
  private get users(): Collection<AuthUser> {
    return this.database.db.collection<AuthUser>('users');
  }

  constructor(private readonly database: MongoDatabase) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.users.createIndex({ id: 1 }, { unique: true, sparse: true });
    await this.users.createIndex({ email: 1 }, { unique: true, sparse: true });
    await this.users.createIndex({ device_uuid: 1 }, { unique: true, sparse: true });
  }

  async createAnonymous(deviceUuid: string): Promise<AuthUser> {
    const user = await this.users.findOneAndUpdate(
      { device_uuid: deviceUuid },
      {
        $setOnInsert: {
          id: randomUUID(),
          auth_type: 'anonymous',
          device_uuid: deviceUuid,
        },
      },
      { upsert: true, returnDocument: 'after', includeResultMetadata: false },
    );
    if (!user) throw new Error('Could not create anonymous user.');
    return user;
  }

  async createEmail(user: AuthUser): Promise<AuthUser> {
    await this.users.insertOne(user);
    return user;
  }

  findByEmail(email: string): Promise<AuthUser | null> {
    return this.users.findOne({ email });
  }

  findById(id: string): Promise<AuthUser | null> {
    return this.users.findOne({ id });
  }
}
