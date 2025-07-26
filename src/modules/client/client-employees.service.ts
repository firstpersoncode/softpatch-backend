import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { ClientEntity } from 'src/entities/client/client.entity';
import {
  DeveloperEmploymentEntity,
  DeveloperEmploymentRepository,
} from 'src/entities/developer/developer_employment.entity';
import { ILike, In } from 'typeorm';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';

@Injectable()
export class ClientEmployeesService {
  constructor(
    private readonly developerEmploymentRepository: DeveloperEmploymentRepository,
    private readonly clientJobRepository: ClientJobRepository,
  ) {}

  async getEmployees(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    filters: {
      page?: number;
      limit?: number;
      term?: string;
      work_setups?: string;
      job_arrangements?: string;
      locations?: string;
      timezones?: string;
      frameworks?: string;
    },
  ): Promise<ClientJobEntity[]> {
    const client = session.user.entity;

    const where: any = {
      client: { id: client.id },
    };

    if (filters.work_setups) {
      where.work_setup = In(filters.work_setups.split(','));
    }

    if (filters.job_arrangements) {
      where.job_arrangement = In(filters.job_arrangements.split(','));
    }

    if (filters.locations) {
      where.location = In(filters.locations.split(','));
    }

    if (filters.timezones) {
      where.timezone = In(filters.timezones.split(','));
    }

    if (filters.frameworks) {
      where.frameworks = { id: In(filters.frameworks.split(',').map(Number)) };
    }

    const wheres: any[] = [];

    if (filters.term) {
      wheres.push({ ...where, title: ILike(`%${filters.term}%`) });
      wheres.push({
        ...where,
        employments: {
          developer: {
            profile: { name: ILike(`%${filters.term}%`) },
          },
        },
      });
      wheres.push({
        ...where,
        employments: {
          developer: {
            user: { username: ILike(`%${filters.term}%`) },
          },
        },
      });
    }

    const take = Number(filters.limit ?? 10);
    const skip = Number(filters.page ?? 0) * Number(filters.limit ?? 10);

    const jobs = await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        files: true,
        employments: {
          developer: {
            profile: true,
            user: true,
          },
        },
      },
      skip,
      take,
    });

    jobs.forEach((job) => {
      job.employments.forEach((employment) => {
        delete employment.developer.user.password;
      });
    });

    return jobs.filter((job) => job.employments.length > 0);
  }

  async countEmployees(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    filters: {
      term?: string;
      work_setups?: string;
      job_arrangements?: string;
      locations?: string;
      timezones?: string;
      frameworks?: string;
    },
  ): Promise<number> {
    const client = session.user.entity;

    const where: any = {
      client: { id: client.id },
    };

    if (filters.work_setups) {
      where.work_setup = In(filters.work_setups.split(','));
    }

    if (filters.job_arrangements) {
      where.job_arrangement = In(filters.job_arrangements.split(','));
    }

    if (filters.locations) {
      where.location = In(filters.locations.split(','));
    }

    if (filters.timezones) {
      where.timezone = In(filters.timezones.split(','));
    }

    if (filters.frameworks) {
      where.frameworks = { id: In(filters.frameworks.split(',').map(Number)) };
    }

    const wheres: any[] = [];

    if (filters.term) {
      wheres.push({ ...where, title: ILike(`%${filters.term}%`) });
      wheres.push({
        ...where,
        employments: {
          developer: {
            profile: { name: ILike(`%${filters.term}%`) },
          },
        },
      });
      wheres.push({
        ...where,
        employments: {
          developer: {
            user: { username: ILike(`%${filters.term}%`) },
          },
        },
      });
    }

    const jobs = await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        employments: true,
      },
    });

    return jobs.filter((job) => job.employments.length > 0).length;
  }

  async getEmployeeDetails(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    id: DeveloperEmploymentEntity['id'],
  ): Promise<DeveloperEmploymentEntity> {
    const client = session.user.entity;

    const employee = await this.developerEmploymentRepository.findOne({
      where: { id, job: { client: { id: client.id } } },
      relations: {
        job: {
          frameworks: true,
          optional_frameworks: true,
          client: {
            profile: true,
          },
          files: true,
        },
        developer: {
          user: true,
          profile: true,
          setting: true,
          employments: {
            job: {
              frameworks: true,
              optional_frameworks: true,
              client: {
                profile: true,
              },
              files: true,
            },
          },
        },
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    delete employee.developer.user.password;

    return employee;
  }
}
