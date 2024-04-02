import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgencyDto } from './agency.dtos';
import { Response } from 'express';
import { AgencyEntity } from 'src/entities/agency.entity';
import { AgencyProfileEntity } from 'src/entities/agency_profile.entity';
import { JWTService } from 'src/services/jwt.service';
import { SessionDto } from 'src/dtos/auth.dtos';

@Injectable()
export class AgencyService {
  constructor(
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    @InjectRepository(AgencyProfileEntity)
    private readonly agencyProfileRepository: Repository<AgencyProfileEntity>,
    private readonly jwtService: JWTService,
  ) {}

  async getUser(session: SessionDto): Promise<AgencyEntity & { type: string }> {
    const user = await this.agencyRepository.findOne({
      where: { id: session.id },
      select: {
        id: true,
        username: true,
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

    return { ...user, type: session.type };
  }

  async saveProfile(
    session: SessionDto,
    res: Response,
    agency: AgencyDto,
  ): Promise<AgencyEntity & { type: string }> {
    const { type, ...user } = await this.getUser(session);

    try {
      const savedProfile = await this.agencyProfileRepository.save({
        ...agency.profile,
        agency: user,
      });

      const token = this.jwtService.createToken({
        payload: {
          id: user.id,
          role: 'agency',
          type: type !== 'signin' ? 'signin' : type,
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return {
        ...user,
        profile: savedProfile,
        type: type !== 'signin' ? 'signin' : type,
      };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
