import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class AdminRegisterGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    const xHeader = request.headers?.['x-admin-register-key'];
    if (!xHeader || xHeader !== process.env.ADMIN_REGISTER_KEY)
      throw new UnauthorizedException('Unauthorized.');

    return true;
  }
}
