import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DeveloperDto,
  JobDto,
  ProfileDto,
  TestDto,
  TrainingDto,
} from './agency.dtos';
import { UserService } from '../user/user.service';
import { Request, Response } from 'express';
import { AgencyEntity } from './agency.entity';
import { AgencyDeveloperEntity } from './agency-developer.entity';
import { AgencyJobEntity } from './agency-job.entity';
import { AgencyTestEntity } from './agency-test.entity';
import { AgencyTrainingEntity } from './agency-training.entity';
import { createToken } from 'src/utils/jwt';

@Injectable()
export class AgencyService {
  constructor(
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    @InjectRepository(AgencyDeveloperEntity)
    private readonly agencyDeveloperRepository: Repository<AgencyDeveloperEntity>,
    @InjectRepository(AgencyJobEntity)
    private readonly agencyJobRepository: Repository<AgencyJobEntity>,
    @InjectRepository(AgencyTestEntity)
    private readonly agencyTestRepository: Repository<AgencyTestEntity>,
    @InjectRepository(AgencyTrainingEntity)
    private readonly agencyTrainingRepository: Repository<AgencyTrainingEntity>,
    private readonly userService: UserService,
  ) {}

  async getProfile(req: Request): Promise<AgencyEntity & { type: string }> {
    const { type, ...user } = await this.userService.getUser(req);
    const profile = await this.agencyRepository.findOne({
      where: { user },
      relations: {
        developers: true,
        jobs: true,
        tests: true,
        trainings: true,
      },
    });

    return { ...user, ...profile, type };
  }

  async storeProfile(
    req: Request,
    res: Response,
    profile: ProfileDto,
  ): Promise<AgencyEntity & { type: string }> {
    const { type, ...user } = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    try {
      if (!savedProfile) {
        const updatedProfile = await this.agencyRepository.save({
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
          secure: true,
          maxAge: 1 * 60 * 60 * 1000,
        });

        return { ...user, ...updatedProfile, type };
      }

      const newProfile = await this.agencyRepository.save({
        ...savedProfile,
        ...profile,
      });

      return { ...user, ...newProfile, type };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async storeDeveloper(
    req: Request,
    developer: DeveloperDto,
  ): Promise<AgencyDeveloperEntity> {
    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      if (developer.id) {
        return this.agencyDeveloperRepository.save({
          id: developer.id,
          ...developer,
        });
      }

      return this.agencyDeveloperRepository.save({
        agency: savedProfile,
        ...developer,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async deleteDeveloper(req: Request, developerId: number): Promise<void> {
    if (!developerId) throw new ForbiddenException('Invalid id');

    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      await this.agencyDeveloperRepository.delete({
        id: developerId,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async storeJob(req: Request, job: JobDto): Promise<AgencyJobEntity> {
    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      if (job.id) {
        return this.agencyJobRepository.save({
          id: job.id,
          ...job,
        });
      }

      return this.agencyJobRepository.save({
        agency: savedProfile,
        ...job,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async deleteJob(req: Request, jobId: number): Promise<void> {
    if (!jobId) throw new ForbiddenException('Invalid id');

    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      await this.agencyJobRepository.delete({
        id: jobId,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async storeTest(req: Request, test: TestDto): Promise<AgencyTestEntity> {
    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      if (test.id) {
        return this.agencyTestRepository.save({
          id: test.id,
          ...test,
        });
      }

      return this.agencyTestRepository.save({
        agency: savedProfile,
        ...test,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async deleteTest(req: Request, testId: number): Promise<void> {
    if (!testId) throw new ForbiddenException('Invalid id');

    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      await this.agencyTestRepository.delete({
        id: testId,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async storeTraining(
    req: Request,
    training: TrainingDto,
  ): Promise<AgencyTrainingEntity> {
    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      if (training.id) {
        return this.agencyTrainingRepository.save({
          id: training.id,
          ...training,
        });
      }

      return this.agencyTrainingRepository.save({
        agency: savedProfile,
        ...training,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async deleteTraining(req: Request, trainingId: number): Promise<void> {
    if (!trainingId) throw new ForbiddenException('Invalid id');

    const user = await this.userService.getUser(req);
    const savedProfile = await this.agencyRepository.findOne({
      where: { user },
    });

    if (!savedProfile) throw new NotFoundException('Profile not found');

    try {
      await this.agencyTrainingRepository.delete({
        id: trainingId,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
