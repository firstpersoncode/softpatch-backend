import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import {
  OpeningEntity,
  OpeningRepository,
} from 'src/entities/opening/opening.entity';
import { TokenEntity } from 'src/entities/token.entity';
import {
  OpeningPipelineEntity,
  OpeningPipelineRepository,
} from 'src/entities/opening/opening_pipeline.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { IsNull } from 'typeorm';

export class OpeningDto {
  id?: number;
  title: string;
  description?: string;
  salary_min: number;
  salary_max?: number;
  salary_currency: string;
  salary_frequency: string;
  location: string;
  timezone: string;
  work_setup: string;
  job_arrangement: string;
  frameworks: FrameworkEntity[];
  optional_frameworks: FrameworkEntity[];
  years_of_experience: number;
  start_date: Date;
  end_date?: Date;
}

export class OpeningFiltersDto {
  page?: number;
  limit?: number;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  sortBy?: string;
}

@Injectable()
export class RecruiterOpeningService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly openingRepository: OpeningRepository,
    private readonly openingPipelineRepository: OpeningPipelineRepository,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async getOpenings(session: TokenEntity, filters: OpeningFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const sort = filters.sort || 'desc';
    const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const openings = await this.openingRepository.find({
      where: {
        company: { id: selectedCompany.id },
      },
      relations: {
        frameworks: true,
        optional_frameworks: true,
        company: true,
        pipelines: {
          candidates: true,
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      order: {
        [sortBy]: sort.toUpperCase(),
        pipelines: {
          created_at: 'DESC',
        },
      },
    });

    return openings;
  }

  async countOpenings(session: TokenEntity) {
    // const page = filters.page || 1;
    // const limit = filters.limit || 10;
    // const sort = filters.sort || 'desc';
    // const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return 0;

    const openings = await this.openingRepository.count({
      where: {
        company: { id: selectedCompany.id },
      },
      relations: {
        frameworks: true,
        optional_frameworks: true,
        company: true,
        pipelines: {
          candidates: true,
        },
      },
    });

    return openings;
  }

  async getInactiveOpenings(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const openings = await this.openingRepository.find({
      where: {
        company: { id: selectedCompany.id },
      },
      relations: {
        pipelines: true,
      },
    });

    return openings.filter((opening) => {
      if (opening.pipelines.length === 0) return true;

      const hasActivePipeline = opening.pipelines.some(
        (pipeline) => !pipeline.finished_at,
      );

      return !hasActivePipeline;
    });
  }

  async finishOpening(session: TokenEntity, openingId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You must select a company before finishing an opening.',
      );
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingId,
        company: { id: selectedCompany.id },
      },
      relations: {
        pipelines: true,
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    const activePipeline = opening.pipelines.find(
      (pipeline) => !pipeline.finished_at,
    );

    if (!activePipeline) {
      throw new ForbiddenException(
        'No active pipeline found for this opening.',
      );
    }

    await this.openingPipelineRepository.update(
      {
        id: activePipeline.id,
      },
      {
        finished_at: new Date(),
      },
    );
  }

  async createOpening(session: TokenEntity, openingData: OpeningDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedCompany = recruiter.company;
    if (!selectedCompany) {
      throw new ForbiddenException(
        'You must select a company before creating an opening.',
      );
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingRepository = entityManager.getRepository(OpeningEntity);
      const openingPipelineRepository = entityManager.getRepository(
        OpeningPipelineEntity,
      );

      const savedOpening = await openingRepository.save({
        title: openingData.title,
        slug: `${openingData.title.replace(/\s+/g, '-').toLowerCase()}_${Date.now()}`,
        description: openingData.description,
        salary_min: openingData.salary_min,
        salary_max: openingData.salary_max,
        salary_currency: openingData.salary_currency,
        salary_frequency: openingData.salary_frequency,
        location: openingData.location,
        timezone: openingData.timezone,
        work_setup: openingData.work_setup,
        job_arrangement: openingData.job_arrangement,
        frameworks: openingData.frameworks,
        optional_frameworks: openingData.optional_frameworks,
        years_of_experience: openingData.years_of_experience,
        company: selectedCompany,
      });

      // Create default pipeline for the opening
      await openingPipelineRepository.save({
        start_date: new Date(openingData.start_date),
        end_date: openingData.end_date ? new Date(openingData.end_date) : null,
        opening: savedOpening,
      });
    });
  }

  async createOpeningPipeline(openingData: OpeningDto) {
    const opening = await this.openingRepository.findOne({
      where: { id: openingData.id },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    const hasActivePipeline = await this.openingPipelineRepository.findOne({
      where: {
        opening: { id: opening.id },
        finished_at: IsNull(),
      },
    });

    if (hasActivePipeline) {
      throw new ForbiddenException(
        'An active pipeline already exists for this opening.',
      );
    }

    await this.openingPipelineRepository.save({
      start_date: new Date(openingData.start_date),
      end_date: openingData.end_date ? new Date(openingData.end_date) : null,
      opening,
    });
  }

  // async saveData(
  //   data: {
  //     recruiter: RecruiterEntity;
  //     company: OpeningDto;
  //   },
  //   repository: any,
  //   memberRepository: any,
  // ) {
  //   const { recruiter, company } = data;

  //   const savedOpening = await repository.save({
  //     ...(company.id ? { id: company.id } : {}),
  //     name: company.name,
  //     website: company.website,
  //     email: company.email,
  //     address: company.address,
  //     country: company.country,
  //   });

  //   if (!company.id) {
  //     await memberRepository.save({
  //       recruiter,
  //       company: savedOpening,
  //       role: 'owner',
  //     });
  //   }
  // }

  // async updateOpening(
  //   session: TokenEntity,
  //   companyId: number,
  //   companyData: OpeningDto,
  // ) {
  //   const recruiter = await this.recruiterService.getEntity(session);
  //   if (!recruiter) {
  //     throw new NotFoundException('Recruiter entity not found.');
  //   }

  //   const isOwner = await this.companyMemberRepository.findOne({
  //     where: {
  //       recruiter: { id: recruiter.id },
  //       company: { id: companyId },
  //       role: 'owner',
  //     },
  //   });

  //   if (!isOwner) {
  //     throw new ForbiddenException(
  //       'You do not have permission to update this company.',
  //     );
  //   }

  //   await this.companyRepository.update({ id: companyId }, companyData);
  // }

  // async deleteOpening(session: TokenEntity, companyId: number) {
  //   const recruiter = await this.recruiterService.getEntity(session);
  //   if (!recruiter) {
  //     throw new NotFoundException('Recruiter entity not found.');
  //   }

  //   const isOwner = await this.companyMemberRepository.findOne({
  //     where: {
  //       recruiter: { id: recruiter.id },
  //       company: { id: companyId },
  //       role: 'owner',
  //     },
  //   });

  //   if (!isOwner) {
  //     throw new ForbiddenException(
  //       'You do not have permission to delete this company.',
  //     );
  //   }

  //   await this.companyRepository.delete({ id: companyId });
  // }
}
