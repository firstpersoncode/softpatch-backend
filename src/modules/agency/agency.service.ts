import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileDto } from './agency.dtos';
import { UserService } from '../user/user.service';
import { Request } from 'express';
import { AgencyEntity } from './agency.entity';

@Injectable()
export class AgencyService {
  constructor(
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    private readonly userService: UserService,
  ) {}

  async getProfile(req: Request): Promise<AgencyEntity> {
    const user = await this.userService.getUser(req);
    const profile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!profile) throw new NotFoundException('Profile not found');

    return profile;
  }

  async storeProfile(req: Request, profile: ProfileDto): Promise<AgencyEntity> {
    const user = await this.userService.getUser(req);

    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) {
      try {
        const newProfile = await this.agencyRepository.save({
          ...profile,
          user,
        });

        return newProfile;
      } catch (err) {
        throw new InternalServerErrorException(err.message);
      }
    }

    try {
      const updatedProfile = await this.agencyRepository.save({
        ...savedProfile,
        ...profile,
      });

      return updatedProfile;
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
