import {
  ForbiddenException,
  Injectable,
  NestMiddleware,
  // UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Request, Response, NextFunction } from 'express';
import { UserEntity } from './modules/user/user.entity';
import { Repository } from 'typeorm';
import { decodeToken } from './utils/jwt';

@Injectable()
export class AppMiddleware implements NestMiddleware {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    // const authHeader = req.headers?.['x-authentication'];
    // if (!authHeader || authHeader !== process.env.HEADER_AUTHENTICATION_SECRET)
    //   throw new UnauthorizedException('Authentication header not found');

    if (req.cookies.session) {
      const token = req.cookies.session;
      const decodedToken = decodeToken(token);

      const user = await this.userRepository.findOne({
        where: { id: decodedToken.payload.id },
        select: {
          id: true,
          username: true,
          role: true,
        },
      });

      if (user && !user.active) {
        res.clearCookie('session');
        throw new ForbiddenException('Account is closed');
      }
    }

    next();
  }
}
