import { Injectable } from '@nestjs/common';
import { AgencyDto } from './agency.dtos';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AgencyProfileRepository } from 'src/repositories/agency/agency_profile.repository';

@Injectable()
export class AgencyProfileService {
  constructor(
    private readonly agencyProfileRepository: AgencyProfileRepository,
  ) {}

  async saveProfile(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    body: AgencyDto,
  ): Promise<void> {
    const entity = session.user.entity;

    await this.agencyProfileRepository.save({
      ...body.profile,
      agency: entity,
    });
  }
}
