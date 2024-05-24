import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { validateEmail } from 'src/utils/helper';

@Injectable()
export class ValidatorUsernameGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();
    const body = request.body;

    if (
      !body.username ||
      body.username.length < 8 ||
      !validateEmail(body.username)
    )
      throw new UnauthorizedException(
        'Invalid email and/or password, please try again.',
      );

    return true;
  }
}
