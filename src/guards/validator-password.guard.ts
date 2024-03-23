import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { validatePassword } from 'src/utils/helper';

@Injectable()
export class ValidatorPasswordGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();
    const body = request.body;

    if (
      !body.password ||
      body.password.length < 8 ||
      !validatePassword(body.password)
    )
      throw new ForbiddenException('Invalid password');

    return true;
  }
}
