import { AuthService } from '../src/auth/auth.service';
import { AuthRepository, AuthUser } from '../src/auth/auth.repository';
import { randomUUID } from 'node:crypto';

class MemoryAuthRepository extends AuthRepository {
  private readonly usersByEmail = new Map<string, AuthUser>();
  private readonly usersByDevice = new Map<string, AuthUser>();

  async createAnonymous(deviceUuid: string): Promise<AuthUser> {
    let user = this.usersByDevice.get(deviceUuid);
    if (!user) {
      user = { id: randomUUID(), auth_type: 'anonymous', device_uuid: deviceUuid };
      this.usersByDevice.set(deviceUuid, user);
    }
    return user;
  }

  async createEmail(user: AuthUser): Promise<AuthUser> {
    if (user.email && this.usersByEmail.has(user.email)) {
      throw { code: 11000 };
    }
    if (user.email) this.usersByEmail.set(user.email, user);
    return user;
  }

  async findByEmail(email: string): Promise<AuthUser | null> {
    return this.usersByEmail.get(email) ?? null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    return [...this.usersByEmail.values(), ...this.usersByDevice.values()]
      .find((user) => user.id === id) ?? null;
  }
}

describe('AuthService', () => {
  it('creates a reusable anonymous identity and refreshes its token', async () => {
    const service = new AuthService(new MemoryAuthRepository());
    const first = await service.createAnonymous('device-uuid-1234');
    const second = await service.createAnonymous('device-uuid-1234');
    expect(first.user_id).toBe(second.user_id);
    expect((await service.refresh(first.refresh_token)).user_id).toBe(first.user_id);
  });

  it('shares registered accounts across service instances', async () => {
    const repository = new MemoryAuthRepository();
    const firstInstance = new AuthService(repository);
    const secondInstance = new AuthService(repository);
    const registered = await firstInstance.register('user@example.com', 'secure-pass');

    expect((await secondInstance.login('user@example.com', 'secure-pass')).user_id)
      .toBe(registered.user_id);
    expect((await secondInstance.refresh(registered.refresh_token)).user_id)
      .toBe(registered.user_id);
  });
});
