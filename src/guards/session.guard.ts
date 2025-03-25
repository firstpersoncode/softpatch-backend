import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { SessionRepository } from 'src/entities/session.entity';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JWTService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const token = request.headers?.['x-token'];
    if (!token) throw new UnauthorizedException('Session not found.');

    try {
      const decodedSession = this.jwtService.decodeToken<{ id: number }>(
        token as string,
      );
      const session = decodedSession.payload;
      if (!session) throw new UnauthorizedException('Session not found.');
      const savedSession = await this.sessionRepository.findOne({
        where: {
          id: session.id,
          user: { active: true },
        },
        relations: { user: true },
        select: { user: { active: true } },
      });
      if (!(savedSession && savedSession.user))
        throw new UnauthorizedException('Session not found.');
    } catch (err) {
      throw new UnauthorizedException('Session not found.');
    }

    return true;
  }
}
