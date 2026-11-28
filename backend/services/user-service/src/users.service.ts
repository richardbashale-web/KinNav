import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from './users.repository';

export interface Favorite {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  type: 'home' | 'work' | 'other';
}

export interface UserProfilePatch {
  display_name?: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly repository: UsersRepository) {}

  getProfile(userId: string): Promise<Record<string, unknown>> {
    return this.repository.getProfile(userId);
  }

  updateProfile(userId: string, patch: UserProfilePatch): Promise<Record<string, unknown>> {
    return this.repository.updateProfile(userId, patch);
  }

  history(userId: string, page: number, limit: number) {
    return this.repository.history(userId, page, limit);
  }

  addFavorite(userId: string, favorite: Omit<Favorite, 'id'>): Promise<Favorite> {
    return this.repository.addFavorite(userId, favorite);
  }

  async removeFavorite(userId: string, id: string): Promise<void> {
    if (!await this.repository.removeFavorite(userId, id)) {
      throw new NotFoundException('Favori introuvable.');
    }
  }
}
