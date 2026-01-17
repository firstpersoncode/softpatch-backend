import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { JWTService } from 'src/services/jwt.service';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenRepository } from 'src/entities/token.entity';
import { MoreThan } from 'typeorm';
import { Reflector } from '@nestjs/core';
import { tokenCacheKey } from 'src/utils/cacheKeys';
import { CacheService } from 'src/services/cache.service';

export const SessionGuardKey = Reflector.createDecorator<{
  key: string;
  onError?: string;
}>();

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
    private readonly cacheService: CacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    let sessionKey = this.reflector.get(SessionGuardKey, context.getHandler());

    if (!sessionKey)
      sessionKey = {
        key: USER_COOKIE_NAME,
      };

    const cookies = request.cookies;
    const token = cookies[sessionKey.key];
    if (!token)
      throw new UnauthorizedException(sessionKey.onError || 'Token not found.');

    const _token = this.jwtService.decodeToken<{
      sub: number;
      role: string;
    }>(token as string);

    if (!_token?.payload)
      throw new UnauthorizedException(sessionKey.onError || 'Token not found.');

    // Two-tier caching strategy:
    // L1: App-level cache (singleton, shared across all requests, 60s TTL)
    // L2: Request-level cache (per-request, auto-cleared after request)
    const cacheKey = tokenCacheKey(_token.payload.sub, _token.payload.role);

    // Unified cache service handles L1 → L2 → DB automatically
    const session = await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        const token = await this.tokenRepository.findOne({
          where: {
            id: _token.payload.sub,
            expired_at: MoreThan(new Date()),
            user: {
              active: true,
              entity_role: _token.payload.role as any,
            },
          },
          relations: {
            user: true,
          },
        });

        return token;
      },
      { logContext: 'Token' },
    );

    if (!session?.user)
      throw new UnauthorizedException(
        sessionKey.onError || 'Session not found.',
      );

    return true;
  }
}
