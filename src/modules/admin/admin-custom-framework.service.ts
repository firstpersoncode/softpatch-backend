import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager, ILike } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { FrameworkDto, FrameworksFiltersDto } from './admin.dtos';
import { DeveloperExperienceRepository } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectRepository } from 'src/entities/developer/developer_project.entity';
import { ClientJobRepository } from 'src/entities/client/client_job.entity';

@Injectable()
export class AdminCustomFrameworkService {
  constructor(
    private readonly frameworkRepository: FrameworkRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
    private readonly developerExperienceRepository: DeveloperExperienceRepository,
    private readonly developerProjectRepository: DeveloperProjectRepository,
    private readonly clientJobRepository: ClientJobRepository,
  ) {}

  async getFrameworks(
    filters: FrameworksFiltersDto,
  ): Promise<FrameworkEntity[]> {
    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    // Sanitize sort direction
    const sortDirection = filters.sort === 'DESC' ? 'DESC' : 'ASC';

    // Sanitize sort field
    const allowedSortFields = [
      'name',
      'source_table',
      'source_column',
      'source_id',
      'created_at',
    ];
    const sortBy = allowedSortFields.includes(filters.sortBy)
      ? filters.sortBy
      : 'created_at';

    // Build the base query that UNIONs all custom frameworks
    let query = `
      WITH all_custom_frameworks AS (
        -- From developer experiences
        SELECT DISTINCT 
          (jsonb_array_elements(custom_frameworks) ->> 'name') as name,
          'developer_experiences' as source_table,
          'custom_frameworks' as source_column,
          id as source_id
        FROM developer_experiences 
        WHERE jsonb_array_length(custom_frameworks) > 0
        
        UNION
        
        -- From developer projects  
        SELECT DISTINCT
          (jsonb_array_elements(custom_frameworks) ->> 'name') as name,
          'developer_projects' as source_table,
          'custom_frameworks' as source_column,
          id as source_id
        FROM developer_projects
        WHERE jsonb_array_length(custom_frameworks) > 0
        
        UNION
        
        -- From client jobs
        SELECT DISTINCT
          (jsonb_array_elements(custom_frameworks) ->> 'name') as name,
          'client_jobs' as source_table,
          'custom_frameworks' as source_column,
          id as source_id
        FROM client_jobs
        WHERE jsonb_array_length(custom_frameworks) > 0
        
        UNION
        
        -- From client jobs optional frameworks
        SELECT DISTINCT
          (jsonb_array_elements(optional_custom_frameworks) ->> 'name') as name,
          'client_jobs' as source_table,
          'optional_custom_frameworks' as source_column,
          id as source_id
        FROM client_jobs
        WHERE jsonb_array_length(optional_custom_frameworks) > 0
      )
      SELECT 
        ROW_NUMBER() OVER() as id,
        name,
        source_table,
        source_column,
        source_id,
        NOW() as created_at,
        NOW() as updated_at
      FROM all_custom_frameworks
      WHERE name IS NOT NULL AND name != ''
    `;

    const queryParams: any[] = [];
    let paramIndex = 1;

    // Add search filter if provided
    if (filters.search) {
      query += ` AND name ILIKE $${paramIndex}`;
      queryParams.push(`%${filters.search}%`);
      paramIndex++;
    }

    query += `
      ORDER BY ${sortBy} ${sortDirection}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    queryParams.push(limit, skip);

    // Execute the query
    const result = await this.frameworkRepository.query(query, queryParams);

    // Transform results to FrameworkEntity-like objects
    return result.map((row: any) => ({
      id: row.id,
      name: row.name,
      created_at: row.created_at,
      updated_at: row.updated_at,
      // Additional metadata for custom frameworks
      source_table: row.source_table,
      source_column: row.source_column,
      source_id: row.source_id,
    })) as FrameworkEntity[];
  }

  async _getFrameworks(
    filters: FrameworksFiltersDto,
  ): Promise<FrameworkEntity[]> {
    const filterSort = filters.sort || 'ASC';
    const sorter = {
      direction: filterSort,
    };

    let order: any = {
      id: sorter,
    };

    if (filters.sortBy) {
      const sortBys = filters.sortBy.split('.');
      if (sortBys.length > 1) {
        order = sortBys.reduceRight((acc: any, cur: string) => {
          return { [cur]: acc };
        }, sorter);
      } else {
        order = {
          [filters.sortBy]: sorter,
        };
      }
    }

    let where: any = {};

    if (filters.search) {
      where = {
        ...where,
        name: ILike(`%${filters.search}%`),
      };
    }

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    return this.frameworkRepository.find({
      where,
      order,
      skip,
      take: limit,
    });
  }

  async countFrameworks(filters: FrameworksFiltersDto): Promise<number> {
    // Build count query for all custom frameworks
    let query = `
      WITH all_custom_frameworks AS (
        -- From developer experiences
        SELECT DISTINCT 
          (jsonb_array_elements(custom_frameworks) ->> 'name') as name
        FROM developer_experiences 
        WHERE jsonb_array_length(custom_frameworks) > 0
        
        UNION
        
        -- From developer projects  
        SELECT DISTINCT
          (jsonb_array_elements(custom_frameworks) ->> 'name') as name
        FROM developer_projects
        WHERE jsonb_array_length(custom_frameworks) > 0
        
        UNION
        
        -- From client jobs
        SELECT DISTINCT
          (jsonb_array_elements(custom_frameworks) ->> 'name') as name
        FROM client_jobs
        WHERE jsonb_array_length(custom_frameworks) > 0
        
        UNION
        
        -- From client jobs optional frameworks
        SELECT DISTINCT
          (jsonb_array_elements(optional_custom_frameworks) ->> 'name') as name
        FROM client_jobs
        WHERE jsonb_array_length(optional_custom_frameworks) > 0
      )
      SELECT COUNT(*) as count
      FROM all_custom_frameworks
      WHERE name IS NOT NULL AND name != ''
    `;

    const queryParams: any[] = [];

    // Add search filter if provided (using parameterized query)
    if (filters.search) {
      query += ` AND name ILIKE $1`;
      queryParams.push(`%${filters.search}%`);
    }

    const result = await this.frameworkRepository.query(query, queryParams);
    return parseInt(result[0].count) || 0;
  }

  async promoteFrameworks(
    frameworks: Array<
      FrameworkDto & {
        source_table: string;
        source_column: string;
        source_id: number;
      }
    >,
  ): Promise<void> {
    return this.entityTransactionService.transaction<void>(
      async (entityManager: EntityManager) => {
        const {
          frameworkRepository,
          developerExperienceRepository,
          developerProjectRepository,
          clientJobRepository,
        } = this.transactionalRepositories(entityManager);

        for (const framework of frameworks) {
          const { repository, entityName } = this.getRepositoryForSourceTable(
            framework.source_table,
            {
              developerExperienceRepository,
              developerProjectRepository,
              clientJobRepository,
            },
          );

          await this.promoteCustomFrameworkToFramework(
            framework,
            repository,
            frameworkRepository,
            entityName,
          );
        }
      },
    );
  }

  async replaceFrameworks(
    frameworks: Array<
      FrameworkDto & {
        source_table: string;
        source_column: string;
        source_id: number;
        target_id: number;
      }
    >,
  ): Promise<void> {
    return this.entityTransactionService.transaction<void>(
      async (entityManager: EntityManager) => {
        const {
          frameworkRepository,
          developerExperienceRepository,
          developerProjectRepository,
          clientJobRepository,
        } = this.transactionalRepositories(entityManager);

        for (const framework of frameworks) {
          const { repository, entityName } = this.getRepositoryForSourceTable(
            framework.source_table,
            {
              developerExperienceRepository,
              developerProjectRepository,
              clientJobRepository,
            },
          );

          await this.replaceCustomFrameworkToFramework(
            framework,
            repository,
            frameworkRepository,
            entityName,
          );
        }
      },
    );
  }

  private getRepositoryForSourceTable(
    sourceTable: string,
    repositories: {
      developerExperienceRepository: any;
      developerProjectRepository: any;
      clientJobRepository: any;
    },
  ) {
    switch (sourceTable) {
      case 'developer_experiences':
        return {
          repository: repositories.developerExperienceRepository,
          entityName: 'Developer Experience',
        };
      case 'developer_projects':
        return {
          repository: repositories.developerProjectRepository,
          entityName: 'Developer Project',
        };
      case 'client_jobs':
        return {
          repository: repositories.clientJobRepository,
          entityName: 'Client Job',
        };
      default:
        throw new BadRequestException(`Invalid source table: ${sourceTable}`);
    }
  }

  private async promoteCustomFrameworkToFramework(
    framework: FrameworkDto & {
      source_table: string;
      source_column: string;
      source_id: number;
    },
    repository: any,
    frameworkRepository: any,
    entityName: string,
  ) {
    const targetColumn = framework.source_column.replace('custom_', '');
    // Find the source entity
    const sourceEntity = await repository.findOne({
      where: { id: Number(framework.source_id) },
      relations: {
        // [framework.source_column]: true,
        [targetColumn]: true,
      },
    });

    if (!sourceEntity) {
      throw new BadRequestException(`${entityName} not found`);
    }

    if (!sourceEntity[framework.source_column]?.length) {
      throw new BadRequestException('No custom frameworks found');
    }

    // Find the specific framework in the source entity
    const sourceFramework = sourceEntity[framework.source_column].find(
      (f) => f.name === framework.name,
    );

    if (!sourceFramework) {
      throw new BadRequestException(
        `Framework not found in ${entityName.toLowerCase()}`,
      );
    }

    // Create new framework
    const newFramework = await frameworkRepository.save({
      name: sourceFramework.name,
    });

    // Replace the custom framework with the new framework entity
    sourceEntity[framework.source_column] = sourceEntity[
      framework.source_column
    ].filter((f) => f.name !== sourceFramework.name);
    sourceEntity[targetColumn].push(newFramework);

    // Update the source entity
    await repository.save(sourceEntity);
  }

  private async replaceCustomFrameworkToFramework(
    framework: FrameworkDto & {
      source_table: string;
      source_column: string;
      source_id: number;
      target_id: number;
    },
    repository: any,
    frameworkRepository: any,
    entityName: string,
  ) {
    const targetFramework = await frameworkRepository.findOne({
      where: { id: Number(framework.target_id) },
    });
    if (!targetFramework) {
      throw new BadRequestException('Target framework not found');
    }
    const targetColumn = framework.source_column.replace('custom_', '');
    // Find the source entity
    const sourceEntity = await repository.findOne({
      where: { id: Number(framework.source_id) },
      relations: {
        // [framework.source_column]: true,
        [targetColumn]: true,
      },
    });
    if (!sourceEntity) {
      throw new BadRequestException(`${entityName} not found`);
    }
    if (!sourceEntity[framework.source_column]?.length) {
      throw new BadRequestException('No custom frameworks found');
    }
    // Find the specific framework in the source entity
    const sourceFramework = sourceEntity[framework.source_column].find(
      (f) => f.name === framework.name,
    );
    if (!sourceFramework) {
      throw new BadRequestException(
        `Framework not found in ${entityName.toLowerCase()}`,
      );
    }
    // Replace the custom framework with the target framework entity
    sourceEntity[framework.source_column] = sourceEntity[
      framework.source_column
    ].filter((f) => f.name !== sourceFramework.name);
    sourceEntity[targetColumn] = sourceEntity[targetColumn].filter(
      (f) => f.id !== targetFramework.id,
    );
    sourceEntity[targetColumn].push(targetFramework);
    // Update the source entity
    await repository.save(sourceEntity);
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      frameworkRepository:
        this.frameworkRepository.transactional(entityManager),
      developerExperienceRepository:
        this.developerExperienceRepository.transactional(entityManager),
      developerProjectRepository:
        this.developerProjectRepository.transactional(entityManager),
      clientJobRepository:
        this.clientJobRepository.transactional(entityManager),
    };
  }
}
