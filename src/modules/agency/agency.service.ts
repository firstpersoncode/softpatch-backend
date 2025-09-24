import { Injectable } from '@nestjs/common';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import { IsNull, Not } from 'typeorm';
import {
  CategoryEntity,
  CategoryRepository,
} from 'src/entities/category.entity';

@Injectable()
export class AgencyService {
  constructor(
    private readonly agencyRepository: AgencyRepository,
    private readonly categoryRepository: CategoryRepository,
  ) {}

  async getAgencies(): Promise<AgencyEntity[]> {
    return this.agencyRepository.find({
      where: { profile: { id: Not(IsNull()) } },
      relations: { profile: true },
    });
  }

  async getCategories(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({});
  }
}
