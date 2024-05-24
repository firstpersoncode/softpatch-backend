import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { SessionDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly jwtService: JWTService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    const roles = this.reflector.get(Roles, context.getHandler());
    if (!roles?.length) {
      return true;
    }

    const decodedSession = this.jwtService.decodeToken<SessionDto>(
      request.cookies.session,
    );

    const session = decodedSession.payload;
    if (!roles.includes(session.role))
      throw new UnauthorizedException('Unallowed role.');

    return true;
  }
}
