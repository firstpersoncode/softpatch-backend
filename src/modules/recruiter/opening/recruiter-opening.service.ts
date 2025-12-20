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
import { OpeningPipelineRepository } from 'src/entities/opening/opening_pipeline.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { IsNull } from 'typeorm';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';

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
  labels?: AgencyLabelEntity[];
}

export class OpeningFiltersDto {
  page?: number;
  limit?: number;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  sortBy?: string;

  search?: string;
  frameworks?: string;
  labels?: string;
  work_setup?: string;
  job_arrangement?: string;
  location?: string;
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

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) return [];

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const queryBuilder = this.openingRepository
      .createQueryBuilder('opening')
      .leftJoinAndSelect('opening.frameworks', 'frameworks')
      .leftJoinAndSelect('opening.optional_frameworks', 'optional_frameworks')
      .leftJoinAndSelect('opening.labels', 'labels')
      .leftJoinAndSelect('opening.company', 'company')
      .leftJoinAndSelect('opening.pipelines', 'pipelines')
      .leftJoinAndSelect(
        'pipelines.candidates',
        'candidates',
        'candidates.status != :rejectedStatus',
        { rejectedStatus: 'rejected' },
      )
      .where(
        'opening.agency.id = :agencyId AND opening.company.id = :companyId',
        {
          agencyId: selectedAgency.id,
          companyId: selectedCompany.id,
        },
      );

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder
        .innerJoin('opening.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: labels,
        });
    }

    if (filters.frameworks) {
      const frameworkIds = filters.frameworks.split(',').map(Number);
      queryBuilder
        .innerJoin(
          'opening.frameworks',
          'filterFrameworks',
          'filterFrameworks.id IN (:...frameworkIds)',
          { frameworkIds },
        )
        .orWhere((qb) => {
          const subQuery = qb
            .subQuery()
            .select('1')
            .from('openings_optional_frameworks_frameworks', 'oof')
            .where('oof.openingsId = opening.id')
            .andWhere('oof.frameworksId IN (:...frameworkIds)')
            .getQuery();
          return `EXISTS ${subQuery}`;
        });
    }

    if (filters.work_setup) {
      queryBuilder.andWhere('opening.work_setup IN (:...work_setup)', {
        work_setup: filters.work_setup.split(','),
      });
    }

    if (filters.job_arrangement) {
      queryBuilder.andWhere(
        'opening.job_arrangement IN (:...job_arrangement)',
        {
          job_arrangement: filters.job_arrangement.split(','),
        },
      );
    }

    if (filters.location) {
      queryBuilder.andWhere('opening.location IN (:...location)', {
        location: filters.location.split(','),
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(opening.title ILIKE :search OR opening.description ILIKE :search)',
        {
          search: `%${filters.search}%`,
        },
      );
    }

    queryBuilder.addOrderBy('pipelines.created_at', 'DESC');

    if (sortBy === 'candidates') {
      queryBuilder
        .addSelect((subQuery) => {
          return subQuery
            .select('COUNT(DISTINCT oc.id)', 'count')
            .from('opening_candidates', 'oc')
            .innerJoin('opening_pipelines', 'op', 'oc.pipelineId = op.id')
            .where('op.openingId = opening.id');
        }, 'candidate_count')
        .orderBy('candidate_count', sort.toUpperCase() as 'ASC' | 'DESC');
    } else if (sortBy === 'start_date') {
      queryBuilder
        .addSelect((subQuery) => {
          return subQuery
            .select('op.start_date')
            .from('opening_pipelines', 'op')
            .where('op.openingId = opening.id')
            .limit(1);
        }, 'latest_start_date')
        .orderBy('latest_start_date', sort.toUpperCase() as 'ASC' | 'DESC');
    } else if (sortBy === 'status') {
      queryBuilder
        .addSelect((subQuery) => {
          return subQuery
            .select('op.finished_at')
            .from('opening_pipelines', 'op')
            .where('op.openingId = opening.id')
            .limit(1);
        }, 'latest_finished_at')
        .orderBy('latest_finished_at', sort.toUpperCase() as 'ASC' | 'DESC');
    } else {
      queryBuilder.orderBy(
        `opening.${sortBy}`,
        sort.toUpperCase() as 'ASC' | 'DESC',
      );
    }

    queryBuilder.skip((page - 1) * limit).take(limit);

    const { entities: openings } = await queryBuilder.getRawAndEntities();

    openings.forEach((opening) => {
      const currentPipeline = opening.pipelines.find(
        (pipeline) => !pipeline.finished_at,
      );
      opening.pipelines = currentPipeline ? [currentPipeline] : [];
    });

    return openings;
  }

  async countOpenings(session: TokenEntity, filters: OpeningFiltersDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) return 0;

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return 0;

    const queryBuilder = this.openingRepository
      .createQueryBuilder('opening')
      .where(
        'opening.agency.id = :agencyId AND opening.company.id = :companyId',
        {
          agencyId: selectedAgency.id,
          companyId: selectedCompany.id,
        },
      );

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder
        .innerJoin('opening.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: labels,
        });
    }

    if (filters.frameworks) {
      const frameworkIds = filters.frameworks.split(',').map(Number);
      queryBuilder
        .innerJoin(
          'opening.frameworks',
          'filterFrameworks',
          'filterFrameworks.id IN (:...frameworkIds)',
          { frameworkIds },
        )
        .orWhere((qb) => {
          const subQuery = qb
            .subQuery()
            .select('1')
            .from('openings_optional_frameworks_frameworks', 'oof')
            .where('oof.openingsId = opening.id')
            .andWhere('oof.frameworksId IN (:...frameworkIds)')
            .getQuery();
          return `EXISTS ${subQuery}`;
        });
    }

    if (filters.work_setup) {
      queryBuilder.andWhere('opening.work_setup IN (:...work_setup)', {
        work_setup: filters.work_setup.split(','),
      });
    }

    if (filters.job_arrangement) {
      queryBuilder.andWhere(
        'opening.job_arrangement IN (:...job_arrangement)',
        {
          job_arrangement: filters.job_arrangement.split(','),
        },
      );
    }

    if (filters.location) {
      queryBuilder.andWhere('opening.location IN (:...location)', {
        location: filters.location.split(','),
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(opening.title ILIKE :search OR opening.description ILIKE :search)',
        {
          search: `%${filters.search}%`,
        },
      );
    }

    const count = await queryBuilder.getCount();

    return count;
  }

  async getOpeningById(openingId: number): Promise<OpeningEntity> {
    const opening = await this.openingRepository.findOne({
      where: { id: openingId },
      relations: {
        frameworks: true,
        optional_frameworks: true,
        pipelines: {
          candidates: true,
        },
        labels: true,
        company: {
          profile: true,
        },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    const currentPipeline = opening.pipelines.find(
      (pipeline) => !pipeline.finished_at,
    );

    return { ...opening, pipelines: currentPipeline ? [currentPipeline] : [] };
  }

  async createOpening(session: TokenEntity, openingData: OpeningDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    // if ((selectedAgency as any).member.role !== 'owner') {
    //   throw new ForbiddenException(
    //     'You do not have permission to create an opening.',
    //   );
    // }

    const selectedCompany = recruiter.company;
    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingRepository = entityManager.getRepository(OpeningEntity);
      // const openingPipelineRepository = entityManager.getRepository(
      //   OpeningPipelineEntity,
      // );
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);

      const labels: AgencyLabelEntity[] =
        openingData.labels?.filter((l) => l.id) ?? [];

      let newLabels = openingData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      await openingRepository.save({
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
        labels,
        company: selectedCompany,
        agency: selectedAgency,
      });

      // Create default pipeline for the opening
      // await openingPipelineRepository.save({
      //   start_date: new Date(openingData.start_date),
      //   end_date: openingData.end_date ? new Date(openingData.end_date) : null,
      //   opening: savedOpening,
      // });
    });
  }

  async updateOpening(session: TokenEntity, openingData: OpeningDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    // if ((selectedAgency as any).member.role !== 'owner') {
    //   throw new ForbiddenException(
    //     'You do not have permission to update this opening.',
    //   );
    // }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    if (!openingData.id) {
      throw new NotFoundException('Opening ID is required for update.');
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingData.id,
        agency: { id: selectedAgency.id },
        company: { id: selectedCompany.id },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingRepository = entityManager.getRepository(OpeningEntity);
      // const openingPipelineRepository = entityManager.getRepository(
      //   OpeningPipelineEntity,
      // );
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);

      const labels: AgencyLabelEntity[] =
        openingData.labels?.filter((l) => l.id) ?? [];

      let newLabels = openingData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      let shouldUpdate = false;

      if (openingData.title) {
        shouldUpdate = true;
        opening.title = openingData.title;
        opening.slug = `${openingData.title.replace(/\s+/g, '-').toLowerCase()}_${Date.now()}`;
      }

      if (openingData.description) {
        shouldUpdate = true;
        opening.description = openingData.description;
      }

      if (openingData.salary_min) {
        shouldUpdate = true;
        opening.salary_min = openingData.salary_min;
      }

      if (openingData.salary_max) {
        shouldUpdate = true;
        opening.salary_max = openingData.salary_max;
      }

      if (openingData.salary_currency) {
        shouldUpdate = true;
        opening.salary_currency = openingData.salary_currency;
      }

      if (openingData.salary_frequency) {
        shouldUpdate = true;
        opening.salary_frequency = openingData.salary_frequency;
      }

      if (openingData.location) {
        shouldUpdate = true;
        opening.location = openingData.location;
      }

      if (openingData.timezone) {
        shouldUpdate = true;
        opening.timezone = openingData.timezone;
      }

      if (openingData.work_setup) {
        shouldUpdate = true;
        opening.work_setup = openingData.work_setup;
      }

      if (openingData.job_arrangement) {
        shouldUpdate = true;
        opening.job_arrangement = openingData.job_arrangement;
      }

      if (openingData.frameworks) {
        shouldUpdate = true;
        opening.frameworks = openingData.frameworks;
      }

      if (openingData.optional_frameworks) {
        shouldUpdate = true;
        opening.optional_frameworks = openingData.optional_frameworks;
      }

      if (openingData.years_of_experience) {
        shouldUpdate = true;
        opening.years_of_experience = openingData.years_of_experience;
      }

      if (labels.length > 0) {
        shouldUpdate = true;
        opening.labels = labels;
      }

      if (shouldUpdate) await openingRepository.save(opening);

      // const activePipeline = await openingPipelineRepository.findOne({
      //   where: {
      //     opening: { id: opening.id },
      //     finished_at: IsNull(),
      //   },
      // });

      // if (activePipeline) {
      //   const dates: any = {};
      //   if (openingData.start_date) {
      //     dates.start_date = new Date(openingData.start_date);
      //   }

      //   if (openingData.end_date || openingData.end_date === null) {
      //     dates.end_date = openingData.end_date
      //       ? new Date(openingData.end_date)
      //       : activePipeline.end_date
      //         ? null
      //         : activePipeline.end_date;
      //   }

      //   if (Object.keys(dates).length > 0) {
      //     await openingPipelineRepository.update(
      //       { id: activePipeline.id },
      //       {
      //         ...dates,
      //       },
      //     );
      //   }
      // }
    });
  }

  async deleteOpening(session: TokenEntity, openingId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    if ((selectedAgency as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to delete this opening.',
      );
    }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingId,
        agency: { id: selectedAgency.id },
        company: { id: selectedCompany.id },
      },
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
        'Cannot delete opening with active pipelines.',
      );
    }

    await this.openingRepository.delete({ id: opening.id });
  }
}
