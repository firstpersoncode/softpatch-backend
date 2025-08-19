import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { SessionRepository } from 'src/entities/session.entity';
import { JWTService } from 'src/services/jwt.service';
import { IsNull, Not } from 'typeorm';
import { Roles } from './roles.guard';
import { getCookieName } from 'src/utils/helper';

export const AuthStates = Reflector.createDecorator<string[]>();

@Injectable()
export class AuthStateGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();
    const authStates = this.reflector.get(AuthStates, context.getHandler());
    if (!authStates?.length) {
      return true;
    }

    const roles = this.reflector.get(Roles, context.getHandler());

    for (const role of roles) {
      const cookies = request.cookies;
      const token = cookies[getCookieName(role)];

      if (!token) continue;

      const decodedSession = this.jwtService.decodeToken<{ id: number }>(
        token as string,
      );

      if (!decodedSession) continue;

      const session = decodedSession.payload;

      const savedSession = await this.sessionRepository.findOne({
        where: {
          id: session.id,
          user: { active: true },
          auth: { id: Not(IsNull()) },
        },
        relations: { user: true, auth: true },
        select: { user: { active: true }, auth: { state: true } },
      });

      if (!savedSession?.auth) continue;
      if (!authStates.includes(savedSession.auth.state)) continue;

      return true;
    }

    throw new UnauthorizedException('Unauthorized.');
  }
}
