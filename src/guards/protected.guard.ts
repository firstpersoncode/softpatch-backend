import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { SessionDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class ProtectedGuard implements CanActivate {
  constructor(private readonly jwtService: JWTService) {}

  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    if (!request.cookies?.session)
      throw new UnauthorizedException('Session not found');

    const decodedSession = this.jwtService.decodeToken<SessionDto>(
      request.cookies.session,
    );

    const session = decodedSession.payload;

    if (!session) throw new UnauthorizedException('Session not found');

    return true;
  }
}
