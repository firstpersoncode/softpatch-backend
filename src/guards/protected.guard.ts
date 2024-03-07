import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { decodeToken } from 'src/utils/jwt';

@Injectable()
export class ProtectedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    if (!request.cookies?.session)
      throw new ForbiddenException('Session not found');

    const session = request.cookies.session;

    const decodedSession = decodeToken(session);

    const user = decodedSession.payload;

    if (!user) throw new ForbiddenException('Session not found');

    return true;
  }
}
