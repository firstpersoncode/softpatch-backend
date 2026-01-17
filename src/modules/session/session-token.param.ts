import {
  createParamDecorator,
  ExecutionContext,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { JWTService } from 'src/services/jwt.service';
import { MoreThan } from 'typeorm';
import { tokenCacheKey } from 'src/utils/cacheKeys';
import { CacheService } from 'src/services/cache.service';

@Injectable()
class ParseSessionTokenPipe implements PipeTransform {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JWTService,
    private readonly cacheService: CacheService,
  ) {}

  async transform(token: any): Promise<TokenEntity> {
    if (!token) return null;
    const _token = this.jwtService.decodeToken<{
      sub: number;
      role: string;
    }>(token);
    if (!_token?.payload) return null;

    // Two-tier caching strategy (same as SessionGuard)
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
      { logContext: 'Token - Param' },
    );

    if (!session?.user) {
      return null;
    }

    return session;
  }
}

export const SessionToken = (cookieName: string) =>
  createParamDecorator((cookieName: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const cookies = request.cookies;
    const token = cookies[cookieName];

    return token;
  })(cookieName, ParseSessionTokenPipe);
