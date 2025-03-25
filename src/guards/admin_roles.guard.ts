import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { SessionRepository } from 'src/entities/session.entity';
import { AdminRepository } from 'src/entities/admin/admin.entity';
import { JWTService } from 'src/services/jwt.service';

export const AdminRoles = Reflector.createDecorator<string[]>();

@Injectable()
export class AdminRolesGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly adminRepository: AdminRepository,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const roles = this.reflector.get(AdminRoles, context.getHandler());
    if (!roles?.length) {
      return true;
    }

    const token = request.headers?.['x-token'];
    if (!token) throw new UnauthorizedException('Unauthorized.');

    try {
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

      const admin = await this.adminRepository.findOne({
        where: { user: { id: savedSession.user.id } },
      });

      if (!admin) throw new UnauthorizedException('Unauthorized.');

      if (!roles.includes(admin.role))
        throw new UnauthorizedException('Unauthorized.');
    } catch (err) {
      throw new UnauthorizedException('Unauthorized.');
    }

    return true;
  }
}
