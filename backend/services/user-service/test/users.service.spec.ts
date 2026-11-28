import { NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Favorite, UserProfilePatch } from '../src/users.service';
import { UsersRepository } from '../src/users.repository';
import { UsersService } from '../src/users.service';

class MemoryUsersRepository extends UsersRepository {
  private readonly favorites = new Map<string, Favorite[]>();
  private readonly profiles = new Map<string, Record<string, unknown>>();

  async getProfile(userId: string): Promise<Record<string, unknown>> {
    return this.profiles.get(userId) ?? { id: userId, auth_type: 'anonymous', tier: 'anonymous' };
  }

  async updateProfile(
    userId: string,
    patch: UserProfilePatch,
  ): Promise<Record<string, unknown>> {
    const profile = { ...await this.getProfile(userId), ...patch, id: userId };
    this.profiles.set(userId, profile);
    return profile;
  }

  async history(userId: string, page: number, limit: number) {
    return { items: [], page, limit, total: 0 };
  }

  async addFavorite(userId: string, favorite: Omit<Favorite, 'id'>): Promise<Favorite> {
    const created = { ...favorite, id: randomUUID() };
    const items = this.favorites.get(userId) ?? [];
    items.push(created);
    this.favorites.set(userId, items);
    return created;
  }

  async removeFavorite(userId: string, id: string): Promise<boolean> {
    const items = this.favorites.get(userId) ?? [];
    const remaining = items.filter((item) => item.id !== id);
    if (remaining.length === items.length) return false;
    this.favorites.set(userId, remaining);
    return true;
  }
}

describe('UsersService', () => {
  it('shares favorites across service instances', async () => {
    const repository = new MemoryUsersRepository();
    const firstInstance = new UsersService(repository);
    const secondInstance = new UsersService(repository);
    const favorite = await firstInstance.addFavorite('user-1', {
      name: 'Maison',
      lat: -4.325,
      lng: 15.322,
      type: 'home',
    });
    expect(favorite.id).toBeTruthy();
    await expect(secondInstance.removeFavorite('user-1', favorite.id)).resolves.toBeUndefined();
    await expect(secondInstance.removeFavorite('user-1', favorite.id)).rejects.toThrow(NotFoundException);
  });
});
