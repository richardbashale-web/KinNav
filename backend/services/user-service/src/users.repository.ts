import { Injectable, OnModuleInit } from '@nestjs/common';
import { Collection, Document } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { MongoDatabase } from './mongo.database';
import type { Favorite, UserProfilePatch } from './users.service';

export abstract class UsersRepository {
  abstract getProfile(userId: string): Promise<Record<string, unknown>>;
  abstract updateProfile(userId: string, patch: UserProfilePatch): Promise<Record<string, unknown>>;
  abstract history(userId: string, page: number, limit: number): Promise<{
    items: Record<string, unknown>[];
    page: number;
    limit: number;
    total: number;
  }>;
  abstract addFavorite(userId: string, favorite: Omit<Favorite, 'id'>): Promise<Favorite>;
  abstract removeFavorite(userId: string, id: string): Promise<boolean>;
}

interface StoredUser extends Document {
  id: string;
  auth_type: string;
  tier?: string;
  display_name?: string;
}

interface StoredFavorite extends Document, Favorite {
  user_id: string;
}

@Injectable()
export class MongoUsersRepository extends UsersRepository implements OnModuleInit {
  private get users(): Collection<StoredUser> {
    return this.database.db.collection<StoredUser>('users');
  }

  private get favorites(): Collection<StoredFavorite> {
    return this.database.db.collection<StoredFavorite>('favorites');
  }

  constructor(private readonly database: MongoDatabase) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.favorites.createIndex({ user_id: 1, id: 1 }, { unique: true });
    await this.database.db.collection('routes').createIndex({ user_id: 1, created_at: -1 });
  }

  async getProfile(userId: string): Promise<Record<string, unknown>> {
    const user = await this.users.findOne({ id: userId });
    if (!user) return { id: userId, auth_type: 'anonymous', tier: 'anonymous' };
    return {
      id: user.id,
      auth_type: user.auth_type,
      tier: user.tier ?? 'anonymous',
      ...(user.display_name === undefined ? {} : { display_name: user.display_name }),
    };
  }

  async updateProfile(
    userId: string,
    patch: UserProfilePatch,
  ): Promise<Record<string, unknown>> {
    await this.users.updateOne(
      { id: userId },
      {
        $set: patch.display_name === undefined ? {} : { display_name: patch.display_name },
        $setOnInsert: { id: userId, auth_type: 'anonymous', tier: 'anonymous' },
      },
      { upsert: true },
    );
    return this.getProfile(userId);
  }

  async history(userId: string, page: number, limit: number) {
    const routes = this.database.db.collection<Document>('routes');
    const filter = { user_id: userId };
    const [documents, total] = await Promise.all([
      routes.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      routes.countDocuments(filter),
    ]);
    const items = documents.map(({ _id: _id, ...route }) => route);
    return { items, page, limit, total };
  }

  async addFavorite(userId: string, favorite: Omit<Favorite, 'id'>): Promise<Favorite> {
    const created: StoredFavorite = { ...favorite, id: randomUUID(), user_id: userId };
    await this.favorites.insertOne(created);
    return {
      id: created.id,
      name: created.name,
      lat: created.lat,
      lng: created.lng,
      ...(created.address === undefined ? {} : { address: created.address }),
      type: created.type,
    };
  }

  async removeFavorite(userId: string, id: string): Promise<boolean> {
    const result = await this.favorites.deleteOne({ user_id: userId, id });
    return result.deletedCount > 0;
  }
}
