import { Injectable, BadRequestException } from '@nestjs/common';
import { EntityManager, ILike, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { FrameworkDto, FrameworksFiltersDto } from './admin.dtos';

@Injectable()
export class AdminFrameworkService {
  constructor(
    private readonly frameworkRepository: FrameworkRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getFrameworks(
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
    let where: any = {};

    if (filters.search) {
      where = {
        ...where,
        name: ILike(`%${filters.search}%`),
      };
    }

    return this.frameworkRepository.count({
      where,
    });
  }

  async getFramework(id: FrameworkEntity['id']): Promise<FrameworkEntity> {
    const framework = await this.frameworkRepository.findOne({
      where: { id },
    });

    if (!framework) throw new BadRequestException('Framework not found');

    return framework;
  }

  async createFramework(framework: FrameworkDto): Promise<FrameworkEntity> {
    return this.frameworkRepository.save({
      name: framework.name,
      description: framework.description,
    });
  }

  async updateFramework(
    id: FrameworkEntity['id'],
    framework: FrameworkDto,
  ): Promise<void> {
    const frameworkEntity = await this.frameworkRepository.findOne({
      where: { id },
    });

    if (!frameworkEntity) throw new BadRequestException('Framework not found');

    await this.frameworkRepository.save({
      id,
      name: framework.name,
      description: framework.description,
      updated_at: new Date(),
    });
  }

  async deleteFrameworks(ids: FrameworkEntity['id'][]): Promise<void> {
    await this.frameworkRepository.delete({
      id: In(ids),
    });
  }

  async uploadFrameworkIcon(id: number, files: any[]): Promise<void> {
    const framework = await this.frameworkRepository.findOne({
      where: { id },
    });

    if (!framework) throw new BadRequestException('Framework not found');

    const file = files[0];
    if (!file) throw new BadRequestException('File not found');

    try {
      const fileLocation = await this.s3UploaderService.uploadFile(file);

      await this.frameworkRepository.save({
        id,
        icon: fileLocation,
      });
    } catch (err) {
      console.error(err);
      throw new BadRequestException('Failed to upload icon');
    }
  }

  async generateFramworks() {
    const frameworks = [
      {
        name: 'React',
        description: 'React framework',
      },
      {
        name: 'Angular',
        description: 'Angular framework',
      },
      {
        name: 'Vue',
        description: 'Vue framework',
      },
    ];

    return this.entityTransactionService.transaction(
      async (entityManager: EntityManager) => {
        const { frameworkRepository } =
          this.transactionalRepositories(entityManager);

        for (const framework of frameworks) {
          await frameworkRepository.save(framework);
        }
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      frameworkRepository:
        this.frameworkRepository.transactional(entityManager),
    };
  }
}
