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
import { getCookieName } from 'src/utils/helper';

export const Roles = Reflector.createDecorator<string[]>();

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const roles = this.reflector.get(Roles, context.getHandler());
    if (!roles?.length) {
      return true;
    }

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
        select: {
          id: true,
          user: { active: true, entity_role: true },
        },
      });

      if (!savedSession?.user) continue;
      if (savedSession.user.entity_role !== role) continue;

      return true;
    }

    throw new UnauthorizedException('Unauthorized.');
  }
}
