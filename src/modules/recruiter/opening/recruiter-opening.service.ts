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
import { ILike, In, IsNull } from 'typeorm';
import {
  OpeningLabelEntity,
  OpeningLabelRepository,
} from 'src/entities/opening/opening_label.entity';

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
  labels?: OpeningLabelEntity[];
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
    private readonly openingLabelRepository: OpeningLabelRepository,
  ) {}

  async getOpenings(session: TokenEntity, filters: OpeningFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const sort = filters.sort || 'desc';
    const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const queryBuilder = this.openingRepository
      .createQueryBuilder('opening')
      .leftJoinAndSelect('opening.frameworks', 'frameworks')
      .leftJoinAndSelect('opening.optional_frameworks', 'optional_frameworks')
      .leftJoinAndSelect('opening.labels', 'labels')
      .leftJoinAndSelect('opening.company', 'company')
      .leftJoinAndSelect('opening.pipelines', 'pipelines')
      .leftJoinAndSelect('pipelines.candidates', 'candidates')
      .where('opening.company.id = :companyId', {
        companyId: selectedCompany.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder.andWhere('labels.id IN (:...labelIds)', {
        labelIds: labels,
      });
    }

    if (filters.frameworks) {
      queryBuilder.andWhere('frameworks.id IN (:...frameworks)', {
        frameworks: filters.frameworks.split(',').map(Number),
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
    // const page = filters.page || 1;
    // const limit = filters.limit || 10;
    // const sort = filters.sort || 'desc';
    // const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return 0;

    const where = {
      company: { id: selectedCompany.id },
    };

    if (filters.labels) {
      where['labels'] = {
        id: In(filters.labels.split(',').map(Number)),
      };
    }

    if (filters.frameworks) {
      where['frameworks'] = {
        id: In(filters.frameworks.split(',').map(Number)),
      };
    }

    if (filters.work_setup) {
      where['work_setup'] = In(filters.work_setup.split(','));
    }

    if (filters.job_arrangement) {
      where['job_arrangement'] = In(filters.job_arrangement.split(','));
    }

    if (filters.location) {
      where['location'] = In(filters.location.split(','));
    }

    const wheres = [];

    if (filters.search) {
      wheres.push([
        { ...where, title: ILike(`%${filters.search}%`) },
        { ...where, description: ILike(`%${filters.search}%`) },
      ]);
    }

    const openings = await this.openingRepository.count({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        company: true,
        pipelines: {
          candidates: true,
        },
        labels: true,
      },
    });

    return openings;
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

  async getOpeningLabels(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const labels = await this.openingLabelRepository.find({
      where: { company: { id: selectedCompany.id } },
    });

    return labels;
  }

  async createOpening(session: TokenEntity, openingData: OpeningDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedCompany = recruiter.company;
    if (!selectedCompany) {
      throw new ForbiddenException(
        'You must select a company before creating an opening.',
      );
    }

    if ((selectedCompany as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to create an opening.',
      );
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingRepository = entityManager.getRepository(OpeningEntity);
      const openingPipelineRepository = entityManager.getRepository(
        OpeningPipelineEntity,
      );
      const openingLabelRepository =
        entityManager.getRepository(OpeningLabelEntity);

      const labels: OpeningLabelEntity[] =
        openingData.labels?.filter((l) => l.id) ?? [];

      let newLabels = openingData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await openingLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            company: selectedCompany,
          })),
        );
        labels.push(...newLabels);
      }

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
        labels,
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

  async updateOpening(session: TokenEntity, openingData: OpeningDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You must select a company before updating an opening.',
      );
    }

    if ((selectedCompany as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to update this opening.',
      );
    }

    if (!openingData.id) {
      throw new NotFoundException('Opening ID is required for update.');
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingData.id,
        company: { id: selectedCompany.id },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingRepository = entityManager.getRepository(OpeningEntity);
      const openingPipelineRepository = entityManager.getRepository(
        OpeningPipelineEntity,
      );
      const openingLabelRepository =
        entityManager.getRepository(OpeningLabelEntity);

      const labels: OpeningLabelEntity[] =
        openingData.labels?.filter((l) => l.id) ?? [];

      let newLabels = openingData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await openingLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            company: selectedCompany,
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

      const activePipeline = await openingPipelineRepository.findOne({
        where: {
          opening: { id: opening.id },
          finished_at: IsNull(),
        },
      });

      if (activePipeline) {
        const dates: any = {};
        if (openingData.start_date) {
          dates.start_date = new Date(openingData.start_date);
        }

        if (openingData.end_date || openingData.end_date === null) {
          dates.end_date = openingData.end_date
            ? new Date(openingData.end_date)
            : activePipeline.end_date
              ? null
              : activePipeline.end_date;
        }

        if (Object.keys(dates).length > 0) {
          await openingPipelineRepository.update(
            { id: activePipeline.id },
            {
              ...dates,
            },
          );
        }
      }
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

  async finishOpeningPipeline(session: TokenEntity, openingId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You must select a company before finishing an opening.',
      );
    }

    // if ((selectedCompany as any).member.role !== 'owner') {
    //   throw new ForbiddenException(
    //     'You do not have permission to finish this opening.',
    //   );
    // }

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

  async deleteOpening(session: TokenEntity, openingId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You must select a company before deleting an opening.',
      );
    }

    if ((selectedCompany as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to delete this opening.',
      );
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingId,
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
