import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EntityManager, ILike, IsNull, Not } from 'typeorm';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DevelopersFiltersDto, InvitedDeveloperDto } from './agency.dtos';

@Injectable()
export class AgencyDevelopersService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  async getDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: DeveloperEntity['id'],
  ): Promise<DeveloperEntity> {
    const developer = await this.developerRepository.findOne({
      where: { id, agency: { id: session.user.entity.id } },
      relations: {
        user: true,
        profile: true,
        agency: { profile: true },
        certifications: true,
        educations: true,
        experiences: true,
        projects: { frameworks: true },
      },
      order: {
        educations: {
          id: 'ASC',
        },
        certifications: {
          id: 'ASC',
        },
        experiences: {
          id: 'ASC',
        },
        projects: {
          id: 'ASC',
        },
      },
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
    });

    return developer;
  }

  async getDevelopers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    filters: DevelopersFiltersDto,
  ): Promise<DeveloperEntity[]> {
    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    const filterProfileStatuses =
      filters.profileStatuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    const isSortByStatus = filters.sortBy === 'status';
    const filterSort = filters.sort || 'ASC';
    const sorter = {
      direction: filterSort,
      nulls: isSortByStatus
        ? filterSort === 'ASC'
          ? 'FIRST'
          : 'LAST'
        : 'LAST',
    };

    let order: any = {
      created_at: sorter,
    };

    if (filters.sortBy)
      order = filters.sortBy.split('.').reduceRight((acc: any, cur: string) => {
        if (cur === 'status') return { user: { registered_at: acc } };
        return { [cur]: acc };
      }, sorter);

    let where: any = {
      agency: { id: session.user.entity.id },
    };

    const wheres = [];

    if (filterStatuses.length) {
      if (filterStatuses.includes('accepted')) {
        where = {
          ...where,
          user: [{ registered_at: Not(IsNull()) }],
        };
      }

      if (filterStatuses.includes('invited')) {
        where = {
          ...where,
          user: [...(where.user || []), { registered_at: IsNull() }],
        };
      }
    }

    if (filterProfileStatuses.length) {
      if (filterProfileStatuses.includes('created')) {
        wheres.push({
          ...where,
          profile: { draft: false },
        });
      }

      if (filterProfileStatuses.includes('draft')) {
        wheres.push({
          ...where,
          profile: { draft: true },
        });
      }

      if (filterProfileStatuses.includes('empty')) {
        wheres.push({
          ...where,
          profile: IsNull(),
        });
      }
    }

    if (filters.search) {
      wheres.push({
        ...where,
        user: Array.isArray(where.user)
          ? where.user.map((wu) => ({
              ...wu,
              username: ILike(`%${filters.search.toLowerCase()}%`),
            }))
          : { username: ILike(`%${filters.search.toLowerCase()}%`) },
      });

      wheres.push({
        ...where,
        profile: {
          ...where.profile,
          name: ILike(`%${filters.search.toLowerCase()}%`),
        },
      });

      wheres.push({
        ...where,
        profile: {
          ...where.profile,
          job_title: ILike(`%${filters.search.toLowerCase()}%`),
        },
      });
    }

    if (!wheres.length) wheres.push(where);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    const records = await this.developerRepository.find({
      where: wheres,
      relations: { user: true, profile: true, agency: true },
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
      order,
      skip,
      take: limit,
    });

    return records;
  }

  async countDevelopers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    filters: DevelopersFiltersDto,
  ): Promise<number> {
    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    const filterProfileStatuses =
      filters.profileStatuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    let where: any = {
      agency: { id: session.user.entity.id },
    };

    const wheres = [];

    if (filterStatuses.length) {
      if (filterStatuses.includes('accepted')) {
        where = {
          ...where,
          user: [{ registered_at: Not(IsNull()) }],
        };
      }

      if (filterStatuses.includes('invited')) {
        where = {
          ...where,
          user: [...(where.user || []), { registered_at: IsNull() }],
        };
      }
    }

    if (filterProfileStatuses.length) {
      if (filterProfileStatuses.includes('created')) {
        wheres.push({
          ...where,
          profile: { draft: false },
        });
      }

      if (filterProfileStatuses.includes('draft')) {
        wheres.push({
          ...where,
          profile: { draft: true },
        });
      }

      if (filterProfileStatuses.includes('empty')) {
        wheres.push({
          ...where,
          profile: IsNull(),
        });
      }
    }

    if (filters.search) {
      wheres.push({
        ...where,
        user: Array.isArray(where.user)
          ? where.user.map((wu) => ({
              ...wu,
              username: ILike(`%${filters.search.toLowerCase()}%`),
            }))
          : { username: ILike(`%${filters.search.toLowerCase()}%`) },
      });

      wheres.push({
        ...where,
        profile: {
          ...where.profile,
          name: ILike(`%${filters.search.toLowerCase()}%`),
        },
      });

      wheres.push({
        ...where,
        profile: {
          ...where.profile,
          job_title: ILike(`%${filters.search.toLowerCase()}%`),
        },
      });
    }

    if (!wheres.length) wheres.push(where);

    return this.developerRepository.count({ where: wheres });
  }

  async inviteDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    body: InvitedDeveloperDto,
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
    });

    if (user) throw new UnauthorizedException('user already exists');

    const password = generatePassword();
    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, developerRepository } =
          this.transactionalRepositories(entityManager);

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'developer',
        });

        await developerRepository.save({
          user: invitedUser,
          invited_by: session.user.entity,
          agency: session.user.entity,
        });

        const emailTemplate = {
          subject: 'You are invited as a Developer of Softpatch',
          to: invitedUser.username,
          html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
          <div style="text-align:center"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/signin?uid=${encodeURIComponent(invitedUser.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a></div>
          `,
        };

        try {
          await this.sendgridService.send(emailTemplate as MailDataRequired);
        } catch (err) {
          throw new InternalServerErrorException(err.message);
        }
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
      developerRepository:
        this.developerRepository.transactional(entityManager),
    };
  }
}
