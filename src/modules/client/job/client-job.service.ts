import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { ILike, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { ClientEntity } from 'src/entities/client/client.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import { ClientJobDto, JobsFiltersDto } from '../client.dtos';
import { ClientJobFileEntity } from 'src/entities/client/client_job-file.entity';

@Injectable()
export class ClientJobService {
  constructor(
    private readonly clientJobRepository: ClientJobRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getJobs(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    filters: JobsFiltersDto,
  ): Promise<ClientJobEntity[]> {
    const filterSort = filters.sort || 'ASC';
    const sorter = {
      direction: filterSort,
      nulls: 'LAST',
    };

    let order: any = {
      created_at: sorter,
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

    const entity = session.user.entity;

    let where: any = { client: { id: entity.id } };
    const wheres = [];

    if (filters.work_setups) {
      const work_setups = filters.work_setups
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, work_setup: In(work_setups) };
    }

    if (filters.job_arrangements) {
      const job_arrangements = filters.job_arrangements
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, job_arrangement: In(job_arrangements) };
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks
        .split(',')
        .map((c) => Number(c.trim()))
        .filter(Boolean);

      // wheres.push({
      //   ...where,
      //   frameworks: { id: In(frameworks) },
      // });

      // wheres.push({
      //   ...where,
      //   optional_frameworks: { id: In(frameworks) },
      // });
      where = { ...where, frameworks: { id: In(frameworks) } };
    }

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        frameworks: { name: ILike(`%${filters.search}%`) },
      });

      wheres.push({
        ...where,
        optional_frameworks: { name: ILike(`%${filters.search}%`) },
      });
    }

    if (!wheres.length) wheres.push(where);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    return this.clientJobRepository.find({
      where: wheres,
      // relations: { frameworks: true },
      order,
      skip,
      take: limit,
    });
  }

  async countJobs(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    filters: JobsFiltersDto,
  ): Promise<number> {
    const entity = session.user.entity;
    let where: any = { client: { id: entity.id } };
    const wheres = [];
    if (filters.work_setups) {
      const work_setups = filters.work_setups
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      where = { ...where, work_setup: In(work_setups) };
    }
    if (filters.job_arrangements) {
      const job_arrangements = filters.job_arrangements
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, job_arrangement: In(job_arrangements) };
    }
    if (filters.frameworks) {
      const frameworks = filters.frameworks
        .split(',')
        .map((c) => Number(c.trim()))
        .filter(Boolean);

      where = { ...where, frameworks: { id: In(frameworks) } };
    }
    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });
      wheres.push({
        ...where,
        frameworks: { name: ILike(`%${filters.search}%`) },
      });

      wheres.push({
        ...where,
        optional_frameworks: { name: ILike(`%${filters.search}%`) },
      });
    }
    if (!wheres.length) wheres.push(where);
    return this.clientJobRepository.count({
      where: wheres,
    });
  }

  async createJob(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    job: ClientJobDto,
  ): Promise<ClientJobEntity> {
    const entity = session.user.entity;
    const frameworks = job.frameworks.filter((f) => f.id);
    const customFrameworks = job.frameworks.filter((f) => !f.id);

    const oframeworks = job.optional_frameworks.filter((f) => f.id);
    const ocustomFrameworks = job.optional_frameworks.filter((f) => !f.id);

    return this.clientJobRepository.save({
      title: job.title,
      slug:
        Date.now() +
        '-' +
        job.title
          .toLowerCase()
          .replace(/ /g, '-')
          .replace(/[^\w-]+/g, ''),
      description: job.description,
      work_setup: job.work_setup,
      location: job.location,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      years_of_experience: job.years_of_experience,
      timezone: job.timezone,
      job_arrangement: job.job_arrangement,
      salary_currency: job.salary_currency,
      salary_frequency: job.salary_frequency,
      frameworks,
      custom_frameworks: customFrameworks,
      optional_frameworks: oframeworks,
      optional_custom_frameworks: ocustomFrameworks,
      client: entity,
    });
  }

  async uploadJobFile(jobId: number, files: any[]): Promise<void> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });

    if (!job) throw new BadRequestException('Job is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const clientJobFileRepository =
          entityManager.getRepository(ClientJobFileEntity);

        if (files.length) {
          for (const file of files) {
            try {
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await clientJobFileRepository.save({
                name: file.originalname,
                location: fileLocation,
                job,
              });
            } catch (err) {
              console.error(err);
            }
          }
        }
      },
    );

    // const uploader = this.uploader.bind(this);

    // const inTenSeconds = new Date(new Date().getTime() + 10 * 1000);
    // NodeSchedule.scheduleJob(inTenSeconds, () => {
    //   uploader(files, test);
    // });
  }

  async getJob(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    id: ClientJobEntity['id'],
  ): Promise<ClientJobEntity> {
    const job = await this.clientJobRepository.findOne({
      where: { id, client: { id: session.user.entity.id } },
      relations: { frameworks: true, optional_frameworks: true, files: true },
    });

    return job;
  }

  async updateJob(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    id: ClientJobEntity['id'],
    job: ClientJobDto,
  ): Promise<void> {
    const entity = session.user.entity;

    const jobEntity = await this.clientJobRepository.findOne({
      where: { id, client: { id: entity.id } },
      relations: { files: true },
    });

    if (!jobEntity) throw new BadRequestException('Job is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const clientJobRepository =
          entityManager.getRepository(ClientJobEntity);
        const clientJobFileRepository =
          entityManager.getRepository(ClientJobFileEntity);

        const currFiles = jobEntity.files.map((f) => f.id);
        const deletedFiles = job.files.length
          ? currFiles.filter((id) => !job.files.map((f) => f.id).includes(id))
          : currFiles;

        if (deletedFiles.length) {
          await clientJobFileRepository.delete({ id: In(deletedFiles) });
        }

        const frameworks = job.frameworks.filter((f) => f.id);
        const customFrameworks = job.frameworks.filter((f) => !f.id);

        const oframeworks = job.optional_frameworks.filter((f) => f.id);
        const ocustomFrameworks = job.optional_frameworks.filter((f) => !f.id);

        await clientJobRepository.save({
          id,
          title: job.title,
          slug:
            Date.now() +
            '-' +
            job.title
              .toLowerCase()
              .replace(/ /g, '-')
              .replace(/[^\w-]+/g, ''),
          description: job.description,
          work_setup: job.work_setup,
          location: job.location,
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          years_of_experience: job.years_of_experience,
          timezone: job.timezone,
          job_arrangement: job.job_arrangement,
          salary_currency: job.salary_currency,
          salary_frequency: job.salary_frequency,
          frameworks,
          custom_frameworks: customFrameworks,
          optional_frameworks: oframeworks,
          optional_custom_frameworks: ocustomFrameworks,
          updated_at: new Date(),
        });
      },
    );
  }

  async deleteJobs(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    ids: ClientJobEntity['id'][],
  ): Promise<void> {
    await this.clientJobRepository.delete({
      id: In(ids),
      client: { id: session.user.entity.id },
    });
  }
}
