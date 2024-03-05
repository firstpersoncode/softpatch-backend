import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileDto } from './developer.dtos';
import { DeveloperEntity } from 'src/modules/developer/developer.entity';
import { UserService } from '../user/user.service';
import { Request, Response } from 'express';
import { createToken } from 'src/utils/jwt';

@Injectable()
export class DeveloperService {
  constructor(
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly userService: UserService,
  ) {}

  async getProfile(req: Request): Promise<DeveloperEntity & { type: string }> {
    const { type, ...user } = await this.userService.getUser(req);
    const profile = await this.developerRepository.findOne({
      where: { user },
    });

    return { ...user, ...profile, type };
  }

  async storeProfile(
    req: Request,
    res: Response,
    profile: ProfileDto,
  ): Promise<DeveloperEntity & { type: string }> {
    const { type, ...user } = await this.userService.getUser(req);
    const savedProfile = await this.developerRepository.findOne({
      where: { user },
    });

    try {
      if (!savedProfile) {
        const updatedProfile = await this.developerRepository.save({
          ...profile,
          user,
        });

        const token = createToken({
          payload: {
            id: user.id,
            role: user.role,
            type: 'signin',
          },
        });

        res.cookie('session', token, {
          httpOnly: true,
          sameSite: 'none',
          // secure: true,
          domain: '*',
          maxAge: 1 * 60 * 60 * 1000,
        });

        return { ...user, ...updatedProfile, type };
      }

      const newProfile = await this.developerRepository.save({
        ...savedProfile,
        ...profile,
      });

      return { ...user, ...newProfile, type };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
