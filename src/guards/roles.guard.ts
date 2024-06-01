import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { SessionEntity } from 'src/entities/session.entity';
import { JWTService } from 'src/services/jwt.service';
import { Repository } from 'typeorm';

export const Roles = Reflector.createDecorator<string[]>();

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const roles = this.reflector.get(Roles, context.getHandler());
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
          user: { active: true, entity_role: true },
        },
      });

      if (
        !(
          savedSession &&
          savedSession.user &&
          roles.includes(savedSession.user.entity_role)
        )
      )
        throw new UnauthorizedException('Unauthorized.');
    } catch (err) {
      throw new UnauthorizedException('Unauthorized.');
    }

    return true;
  }
}
