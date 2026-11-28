import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';

@Injectable()
export class MongoDatabase implements OnModuleInit, OnModuleDestroy {
  private readonly client: MongoClient;
  private database?: Db;

  constructor() {
    const uri = process.env.MONGO_URI;
    if (!uri && process.env.NODE_ENV === 'production') {
      throw new Error('MONGO_URI is required in production.');
    }
    this.client = new MongoClient(uri ?? 'mongodb://127.0.0.1:27017');
  }

  async onModuleInit(): Promise<void> {
    await this.client.connect();
    this.database = this.client.db(process.env.MONGO_DATABASE ?? 'kinnav');
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }

  get db(): Db {
    if (!this.database) throw new Error('MongoDB is not connected.');
    return this.database;
  }
}
