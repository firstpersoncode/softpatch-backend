import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { JWTService } from 'src/services/jwt.service';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenRepository } from 'src/entities/token.entity';
import { MoreThan } from 'typeorm';
import { CacheService } from 'src/services/cache.service';
import { tokenCacheKey } from 'src/utils/cacheKeys';

export const UserRole = Reflector.createDecorator<string>();

@Injectable()
export class UserRoleGuard implements CanActivate {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
    private readonly cacheService: CacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const role = this.reflector.get(UserRole, context.getHandler());
    if (!role) {
      return true;
    }

    const cookies = request.cookies;
    const token = cookies[USER_COOKIE_NAME];
    if (!token) throw new UnauthorizedException('Session not found.');
    const _token = this.jwtService.decodeToken<{
      sub: number;
      role: string;
    }>(token as string);
    if (!_token?.payload) throw new UnauthorizedException('Session not found.');

    // Two-tier caching strategy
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
          relations: { user: true },
        });

        return token;
      },
      { logContext: 'Token - Role Guard' },
    );

    if (!session?.user) throw new UnauthorizedException('Unauthorized role.');

    if (session.user.entity_role !== role) {
      throw new UnauthorizedException('Unauthorized role.');
    }

    return true;
  }
}
