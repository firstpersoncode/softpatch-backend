import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { Response } from 'express';
import { UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class DeveloperAuthService {
  constructor(
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly jwtService: JWTService,
  ) {}

  async signUp(
    body: UserDto,
    res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    const currUser = await this.developerRepository.findOne({
      where: { username: body.username, active: true },
    });

    if (currUser) throw new ForbiddenException('User already exists.');

    try {
      const encryptedPassword = await encodePassword(body.password);

      const newUser = await this.developerRepository.save({
        username: body.username,
        password: encryptedPassword,
        registered_at: new Date(),
      });

      const token = this.jwtService.createToken({
        payload: {
          id: newUser.id,
          role: 'developer',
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
  ): Promise<DeveloperEntity & { type: string }> {
    const currUser = await this.developerRepository.findOne({
      where: { username: body.username, active: true },
      select: {
        id: true,
        username: true,
        password: true,
      },
      relations: {
        profile: true,
        educations: true,
        certifications: true,
        experiences: true,
        projects: {
          frameworks: true,
        },
      },
      order: {
        educations: {
          id: 'ASC',
        },
        certifications: {
          id: 'ASC',
        },
        experiences: {
          id: 'ASC',
        },
        projects: {
          id: 'ASC',
        },
      },
    });

    if (!currUser)
      throw new NotFoundException(
        'Invalid email and/or password, please try again.',
      );

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword)
      throw new ForbiddenException(
        'Invalid email and/or password, please try again.',
      );

    if (!currUser.registered_at) {
      const now = new Date();
      currUser.registered_at = now;
      await this.developerRepository.save({
        id: currUser.id,
        registered_at: now,
      });
    }

    const token = this.jwtService.createToken({
      payload: {
        id: currUser.id,
        role: 'developer',
        type: currUser.profile && !currUser.profile.draft ? 'signin' : 'signup',
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    delete currUser.password;

    return {
      ...currUser,
      type: currUser.profile && !currUser.profile.draft ? 'signin' : 'signup',
    };
  }
}
