import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import * as jwt from 'jsonwebtoken';
import { AuthRepository, AuthUser } from './auth.repository';

@Injectable()
export class AuthService {
  private readonly secret = this.getSecret();

  constructor(private readonly repository: AuthRepository) {}

  private getSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET is required in production.');
    }
    return 'local-development-secret-change-me';
  }

  async createAnonymous(deviceUuid: string) {
    const user = await this.repository.createAnonymous(deviceUuid);
    return this.issue(user);
  }

  async register(email: string, password: string, displayName?: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user: AuthUser = {
      id: randomUUID(),
      auth_type: 'email',
      email: normalizedEmail,
      password_hash: await bcrypt.hash(password, 12),
      ...(displayName === undefined ? {} : { display_name: displayName }),
    };
    try {
      return this.issue(await this.repository.createEmail(user));
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Cette adresse e-mail est déjà utilisée.');
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    const user = await this.repository.findByEmail(email.trim().toLowerCase());
    if (!user?.password_hash || !(await bcrypt.compare(password, user.password_hash))) {
      throw new UnauthorizedException('Adresse e-mail ou mot de passe invalide.');
    }
    return this.issue(user);
  }

  async refresh(token: string) {
    let claims: jwt.JwtPayload;
    try {
      claims = jwt.verify(token, this.secret) as jwt.JwtPayload;
    } catch {
      throw new UnauthorizedException('Jeton de renouvellement invalide.');
    }
    if (claims['token_type'] !== 'refresh' || typeof claims.sub !== 'string') {
      throw new UnauthorizedException('Jeton de renouvellement invalide.');
    }
    const user = await this.repository.findById(claims.sub);
    if (!user) throw new UnauthorizedException('Compte introuvable.');
    return this.issue(user);
  }

  private issue(user: AuthUser) {
    const token = jwt.sign(
      { sub: user.id, auth_type: user.auth_type, token_type: 'access' },
      this.secret,
      { expiresIn: process.env.JWT_EXPIRES_IN ?? '1d' } as jwt.SignOptions,
    );
    const refresh_token = jwt.sign(
      { sub: user.id, token_type: 'refresh' },
      this.secret,
      { expiresIn: '7d' },
    );
    const publicUser = {
      id: user.id,
      auth_type: user.auth_type,
      ...(user.device_uuid ? { device_uuid: user.device_uuid } : {}),
      ...(user.email ? { email: user.email } : {}),
      ...(user.display_name === undefined ? {} : { display_name: user.display_name }),
    };
    return { token, refresh_token, user_id: user.id, user: publicUser };
  }
}

function isDuplicateKeyError(error: unknown): error is { code: number } {
  return typeof error === 'object' && error !== null && 'code' in error &&
    error.code === 11000;
}
