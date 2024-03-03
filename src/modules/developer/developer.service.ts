import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileDto } from './developer.dtos';
import { DeveloperEntity } from 'src/modules/developer/developer.entity';
import { UserService } from '../user/user.service';
import { Request } from 'express';

@Injectable()
export class DeveloperService {
  constructor(
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly userService: UserService,
  ) {}

  async getProfile(req: Request): Promise<DeveloperEntity> {
    const user = await this.userService.getUser(req);
    const profile = await this.developerRepository.findOne({
      where: { user },
    });

    if (!profile) throw new NotFoundException('Profile not found');

    return profile;
  }

  async storeProfile(
    req: Request,
    profile: ProfileDto,
  ): Promise<DeveloperEntity> {
    const user = await this.userService.getUser(req);

    const savedProfile = await this.developerRepository.findOne({
      where: { user },
    });

    if (!savedProfile) {
      try {
        const newProfile = await this.developerRepository.save({
          ...profile,
          user,
        });

        return newProfile;
      } catch (err) {
        throw new InternalServerErrorException(err.message);
      }
    }

    try {
      const updatedProfile = await this.developerRepository.save({
        ...savedProfile,
        ...profile,
      });

      return updatedProfile;
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
