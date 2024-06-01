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
import { IsNull, Not, Repository } from 'typeorm';

export const AuthStates = Reflector.createDecorator<string[]>();

@Injectable()
export class AuthStateGuard implements CanActivate {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const authStates = this.reflector.get(AuthStates, context.getHandler());
    if (!authStates?.length) {
      return true;
    }

    const token = request.headers?.['x-token'];

    if (!token) throw new UnauthorizedException('Unauthorized.');

    try {
      const decodedSession = this.jwtService.decodeToken<{ id: number }>(
        token as string,
      );

      const session = decodedSession.payload;
      const savedSession = await this.sessionRepository.findOne({
        where: {
          id: session.id,
          user: { active: true },
          auth: Not(IsNull()),
        },
        relations: { user: true, auth: true },
        select: { user: { active: true }, auth: { state: true } },
      });

      if (
        !(
          savedSession &&
          savedSession.auth &&
          authStates.includes(savedSession.auth.state)
        )
      )
        throw new UnauthorizedException('Unauthorized.');
    } catch (err) {
      throw new UnauthorizedException('Unauthorized.');
    }

    return true;
  }
}
