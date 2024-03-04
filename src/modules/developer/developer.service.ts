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

    try {
      if (!savedProfile) {
        return this.developerRepository.save({
          ...profile,
          user,
        });
      }

      return this.developerRepository.save({
        ...savedProfile,
        ...profile,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
