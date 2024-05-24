import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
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
      throw new UnauthorizedException(
        'Invalid email and/or password, please try again.',
      );

    return true;
  }
}
