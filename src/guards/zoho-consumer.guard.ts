import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class ZohoConsumerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();

    const xHeader = request.headers?.['x-zoho-consumer-key'];
    if (!xHeader || xHeader !== process.env.ZOHO_CONSUMER_KEY)
      throw new UnauthorizedException('Unauthorized.');

    return true;
  }
}
