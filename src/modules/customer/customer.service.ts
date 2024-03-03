import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileDto } from './customer.dtos';
import { UserService } from '../user/user.service';
import { Request } from 'express';
import { CustomerEntity } from './customer.entity';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,
    private readonly userService: UserService,
  ) {}

  async getProfile(req: Request): Promise<CustomerEntity> {
    const user = await this.userService.getUser(req);
    const profile = await this.customerRepository.findOne({
      where: { user },
    });

    if (!profile) throw new NotFoundException('Profile not found');

    return profile;
  }

  async storeProfile(
    req: Request,
    profile: ProfileDto,
  ): Promise<CustomerEntity> {
    const user = await this.userService.getUser(req);

    const savedProfile = await this.customerRepository.findOne({
      where: { user },
    });

    if (!savedProfile) {
      try {
        const newProfile = await this.customerRepository.save({
          ...profile,
          user,
        });

        return newProfile;
      } catch (err) {
        throw new InternalServerErrorException(err.message);
      }
    }

    try {
      const updatedProfile = await this.customerRepository.save({
        ...savedProfile,
        ...profile,
      });

      return updatedProfile;
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
