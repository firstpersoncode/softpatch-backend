import { Injectable } from '@nestjs/common';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { IsNull, Not } from 'typeorm';
import { CategoryEntity } from 'src/entities/category.entity';
import { CategoryRepository } from 'src/repositories/category.repository';

@Injectable()
export class AgencyService {
  constructor(
    private readonly agencyRepository: AgencyRepository,
    private readonly categoryRepository: CategoryRepository,
  ) {}

  async getAgencies(): Promise<AgencyEntity[]> {
    return this.agencyRepository.find({
      where: { profile: Not(IsNull()) },
      relations: { profile: true },
    });
  }

  async getCategories(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({});
  }
}
