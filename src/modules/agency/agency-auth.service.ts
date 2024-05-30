import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Response } from 'express';
import { UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { AgencyEntity } from 'src/entities/agency.entity';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class AgencyAuthService {
  constructor(
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    private readonly jwtService: JWTService,
  ) {}

  async signUp(
    body: UserDto,
    res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    const currUser = await this.agencyRepository.findOne({
      where: { username: body.username },
    });

    if (currUser) throw new UnauthorizedException('User already exists.');

    try {
      const encryptedPassword = await encodePassword(body.password);

      const newUser = await this.agencyRepository.save({
        username: body.username,
        password: encryptedPassword,
        registered_at: new Date(),
      });

      const token = this.jwtService.createToken({
        payload: {
          id: newUser.id,
          role: 'agency',
          type: 'signup',
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return { ...newUser, profile: null, type: 'signup' };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async signIn(
    body: UserDto,
    res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    const currUser = await this.agencyRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
        password: true,
      },
      relations: {
        profile: true,
        developers: {
          frameworks: true,
        },
        jobs: true,
        tests: true,
        trainings: true,
      },
      order: {
        developers: {
          id: 'ASC',
        },
        jobs: {
          id: 'ASC',
        },
        tests: {
          id: 'ASC',
        },
        trainings: {
          id: 'ASC',
        },
      },
    });

    if (!currUser)
      throw new UnauthorizedException(
        'Invalid email and/or password, please try again.',
      );

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword)
      throw new UnauthorizedException(
        'Invalid email and/or password, please try again.',
      );

    if (!currUser.registered_at) {
      const now = new Date();
      currUser.registered_at = now;
      await this.agencyRepository.save({
        id: currUser.id,
        registered_at: now,
      });
    }

    const token = this.jwtService.createToken({
      payload: {
        id: currUser.id,
        role: 'agency',
        type: 'signin',
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    delete currUser.password;

    return { ...currUser, type: 'signin' };
  }
}
