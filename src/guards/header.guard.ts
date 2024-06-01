import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class HeaderGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    const xHeader = request.headers?.['x-header-authentication'];
    if (!xHeader || xHeader !== process.env.HEADER_AUTHENTICATION_KEY)
      throw new UnauthorizedException('Unauthorized.');

    return true;
  }
}
