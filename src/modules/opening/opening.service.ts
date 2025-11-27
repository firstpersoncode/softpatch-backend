import { Injectable, NotFoundException } from '@nestjs/common';
import { OpeningRepository } from 'src/entities/opening/opening.entity';

export class OpeningFiltersDto {
  page?: number;
  limit?: number;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  sortBy?: string;

  search?: string;
  frameworks?: string;
  work_setup?: string;
  job_arrangement?: string;
  location?: string;
}

@Injectable()
export class OpeningService {
  constructor(private readonly openingRepository: OpeningRepository) {}

  async getOpenings(filters: OpeningFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;

    const queryBuilder = this.openingRepository
      .createQueryBuilder('opening')
      .leftJoinAndSelect('opening.frameworks', 'frameworks')
      .leftJoinAndSelect('opening.optional_frameworks', 'optional_frameworks')
      .leftJoinAndSelect('opening.company', 'company')
      .leftJoinAndSelect('opening.pipelines', 'pipelines');

    if (filters.frameworks) {
      queryBuilder.andWhere(
        '(frameworks.id IN (:...frameworks) OR optional_frameworks.id IN (:...frameworks))',
        {
          frameworks: filters.frameworks.split(',').map(Number),
        },
      );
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
        '(opening.title ILIKE :search OR company.name ILIKE :search OR frameworks.name ILIKE :search OR optional_frameworks.name ILIKE :search)',
        {
          search: `%${filters.search}%`,
        },
      );
    }

    queryBuilder
      .addOrderBy('pipelines.created_at', 'DESC')
      .addSelect((subQuery) => {
        return subQuery
          .select('op.start_date')
          .from('opening_pipelines', 'op')
          .where('op.openingId = opening.id')
          .limit(1);
      }, 'latest_start_date')
      .orderBy('latest_start_date', 'DESC');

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

  async countOpenings(filters: OpeningFiltersDto) {
    const queryBuilder = this.openingRepository
      .createQueryBuilder('opening')
      .leftJoinAndSelect('opening.frameworks', 'frameworks')
      .leftJoinAndSelect('opening.optional_frameworks', 'optional_frameworks')
      .leftJoinAndSelect('opening.company', 'company');

    if (filters.frameworks) {
      queryBuilder.andWhere(
        '(frameworks.id IN (:...frameworks) OR optional_frameworks.id IN (:...frameworks))',
        {
          frameworks: filters.frameworks.split(',').map(Number),
        },
      );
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
        '(opening.title ILIKE :search OR company.name ILIKE :search OR frameworks.name ILIKE :search OR optional_frameworks.name ILIKE :search)',
        {
          search: `%${filters.search}%`,
        },
      );
    }

    const count = await queryBuilder.getCount();

    return count;
  }

  async getOpeningBySlug(slug: string) {
    const opening = await this.openingRepository.findOne({
      where: { slug },
      relations: {
        frameworks: true,
        optional_frameworks: true,
        pipelines: {
          candidates: {
            talent: true,
          },
        },
        labels: true,
        company: true,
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
}
