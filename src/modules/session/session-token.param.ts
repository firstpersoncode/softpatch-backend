import {
  createParamDecorator,
  ExecutionContext,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { JWTService } from 'src/services/jwt.service';
import { MoreThan } from 'typeorm';
import { RequestContextService } from 'src/services/request-context.service';
import { tokenCacheKey } from 'src/utils/cacheKeys';

@Injectable()
class ParseSessionTokenPipe implements PipeTransform {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JWTService,
    private readonly requestContext: RequestContextService,
  ) {}

  async transform(token: any): Promise<TokenEntity> {
    if (!token) return null;
    const _token = this.jwtService.decodeToken<{
      sub: number;
      role: string;
    }>(token);
    if (!_token?.payload) return null;
    
    // Use request-scoped cache to avoid duplicate token queries
    // Same cache key as SessionGuard to ensure both use the same cached value
    const cacheKey = tokenCacheKey(_token.payload.sub, _token.payload.role);
    const session = await this.requestContext.getOrSet(cacheKey, () =>
      this.tokenRepository.findOne({
        where: {
          id: _token.payload.sub,
          expired_at: MoreThan(new Date()),
          user: {
            active: true,
            entity_role: _token.payload.role as any,
          },
        },
        relations: { user: true },
      }),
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
