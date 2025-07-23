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
import { FrameworkEntity } from 'src/entities/framework.entity';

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
      work_setups?: string[];
      job_arrangements?: string[];
      locations?: string[];
      timezones?: string[];
      frameworks?: FrameworkEntity['id'][];
    },
  ): Promise<ClientJobEntity[]> {
    const client = session.user.entity;

    const where: any = {
      client: { id: client.id },
    };

    if (filters.term) {
      where.title = ILike(`%${filters.term}%`);
    }

    if (filters.work_setups) {
      where.work_setup = In(filters.work_setups);
    }

    if (filters.job_arrangements) {
      where.job_arrangement = In(filters.job_arrangements);
    }

    if (filters.locations) {
      where.location = In(filters.locations);
    }

    if (filters.timezones) {
      where.timezone = In(filters.timezones);
    }

    const wheres: any[] = [];
    if (filters.frameworks) {
      wheres.push({ ...where, frameworks: { id: In(filters.frameworks) } });
      wheres.push({
        ...where,
        optional_frameworks: { id: In(filters.frameworks) },
      });
    }

    const skip = filters.page * filters.limit;
    const take = filters.limit;

    const jobs = await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
      },
      skip,
      take,
    });

    const employees = await this.developerEmploymentRepository.find({
      where: {
        job: { id: In(jobs.map((job) => job.id)) },
      },
      relations: {
        job: true,
        developer: {
          user: true,
          profile: true,
          setting: true,
        },
      },
    });

    // delete passwords
    employees.forEach((employee) => {
      delete employee.developer.user.password;
    });

    // group by job
    const groupByJob = jobs.map((job) => {
      const developers = employees.filter(
        (employee) => employee.job.id === job.id,
      );

      return {
        ...job,
        developers,
      };
    });

    return groupByJob;
  }

  async countEmployees(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    filters: {
      term?: string;
      work_setups?: string[];
      job_arrangements?: string[];
      locations?: string[];
      timezones?: string[];
      frameworks?: FrameworkEntity['id'][];
    },
  ): Promise<number> {
    const client = session.user.entity;

    const where: any = {
      client: { id: client.id },
    };

    if (filters.term) {
      where.title = ILike(`%${filters.term}%`);
    }

    if (filters.work_setups) {
      where.work_setup = In(filters.work_setups);
    }

    if (filters.job_arrangements) {
      where.job_arrangement = In(filters.job_arrangements);
    }

    if (filters.locations) {
      where.location = In(filters.locations);
    }

    if (filters.timezones) {
      where.timezone = In(filters.timezones);
    }

    const wheres: any[] = [];
    if (filters.frameworks) {
      wheres.push({ ...where, frameworks: { id: In(filters.frameworks) } });
      wheres.push({
        ...where,
        optional_frameworks: { id: In(filters.frameworks) },
      });
    }

    return this.developerEmploymentRepository.count({
      where: wheres.length > 0 ? wheres : where,
    });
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
