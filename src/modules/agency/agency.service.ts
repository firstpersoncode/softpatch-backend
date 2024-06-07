import { Injectable } from '@nestjs/common';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { IsNull, Not } from 'typeorm';

@Injectable()
export class AgencyService {
  constructor(private readonly agencyRepository: AgencyRepository) {}

  async getAgencies(): Promise<AgencyEntity[]> {
    return this.agencyRepository.find({
      where: { profile: Not(IsNull()) },
      relations: { profile: true },
    });
  }
}
