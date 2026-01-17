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
import { RequestContextService } from 'src/services/request-context.service';
import { tokenCacheKey } from 'src/utils/cacheKeys';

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
    private readonly requestContext: RequestContextService,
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

    // Use request-scoped cache to avoid duplicate token queries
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
        relations: {
          user: true,
        },
      }),
    );

    if (!session?.user)
      throw new UnauthorizedException(
        sessionKey.onError || 'Session not found.',
      );

    return true;
  }
}
