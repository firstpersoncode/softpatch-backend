import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { SessionRepository } from 'src/entities/session.entity';
import { JWTService } from 'src/services/jwt.service';
import { Roles } from './roles.guard';
import { getCookieName } from 'src/utils/helper';
import { Reflector } from '@nestjs/core';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JWTService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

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
        },
        relations: { user: true },
        select: { user: { active: true } },
      });
      if (!savedSession?.user) continue;

      return true;
    }

    throw new UnauthorizedException('Session not found.');
  }
}
