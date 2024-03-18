import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { TokenSession, decodeToken } from 'src/utils/jwt';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    const roles = this.reflector.get(Roles, context.getHandler());
    if (!roles?.length) {
      return true;
    }

    const session = request.cookies.session;
    const decodedSession = decodeToken<TokenSession>(session);
    const user = decodedSession.payload;

    if (!roles.includes(user.role))
      throw new ForbiddenException('Unallowed role.');

    return true;
  }
}
