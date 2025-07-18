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
import { AgencyRepository } from 'src/entities/agency/agency.entity';

export const AgencyRoles = Reflector.createDecorator<string[]>();

@Injectable()
export class AgencyRolesGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly agencyRepository: AgencyRepository,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();
    const roles = this.reflector.get(AgencyRoles, context.getHandler());
    if (!roles?.length) {
      return true;
    }

    const cookies = request.cookies;
    const token = cookies[getCookieName('agency')];

    if (!token) throw new UnauthorizedException('Unauthorized.');

    const decodedSession = this.jwtService.decodeToken<{ id: number }>(
      token as string,
    );

    const session = decodedSession?.payload;
    if (!session) throw new UnauthorizedException('Unauthorized.');

    const savedSession = await this.sessionRepository.findOne({
      where: {
        id: session.id,
        user: { active: true },
      },
      relations: { user: true },
      select: {
        id: true,
        user: { id: true, active: true, entity_role: true },
      },
    });

    if (!(savedSession && savedSession.user))
      throw new UnauthorizedException('Unauthorized.');

    const agency = await this.agencyRepository.findOne({
      where: { user: { id: savedSession.user.id } },
      relations: {
        roles: true,
      },
    });

    if (!agency) throw new UnauthorizedException('Unauthorized.');

    const agencyRoles = agency.roles;

    if (!agencyRoles.some((role) => roles.includes(role.role)))
      throw new UnauthorizedException('Unauthorized.');

    return true;
  }
}
