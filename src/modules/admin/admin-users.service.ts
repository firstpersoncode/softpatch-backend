import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  And,
  Between,
  EntityManager,
  ILike,
  In,
  IsNull,
  LessThanOrEqual,
  MoreThanOrEqual,
  Not,
} from 'typeorm';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { InvitedUserDto, UsersFiltersDto } from './admin.dtos';
import { AVAILABLE_ROLES } from 'src/utils/const';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { AdminRepository } from 'src/repositories/admin/admin.repository';
import { AuthRepository } from 'src/repositories/auth.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { add, sub } from 'date-fns';

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly adminRepository: AdminRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  async getUsers(
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    filters: UsersFiltersDto,
  ): Promise<UserEntity<AdminEntity | AgencyEntity | DeveloperEntity>[]> {
    const filterRoles =
      filters.roles
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean) || [];
    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];
    const isSortByStatus = filters.sortBy === 'status';
    const filterSort = filters.sort || 'ASC';
    const filterSortBy = filters.sortBy
      ? isSortByStatus
        ? 'registered_at'
        : filters.sortBy
      : 'created_at';

    const order = {
      [filterSortBy]: {
        direction: filterSort,
        nulls: isSortByStatus
          ? filterSort === 'ASC'
            ? 'FIRST'
            : 'LAST'
          : 'LAST',
      },
    };

    let where: any = { id: Not(session.user.id) };
    const wheres = [];

    if (filters.search) {
      where = {
        ...where,
        username: ILike(`%${filters.search.toLowerCase()}%`),
      };
    }

    if (filters.registered_start && filters.registered_end) {
      where = {
        ...where,
        registered_at: Between(
          sub(new Date(filters.registered_start), { days: 1 }),
          add(new Date(filters.registered_end), { days: 1 }),
        ),
      };
    } else if (filters.registered_start) {
      where = {
        ...where,
        registered_at: MoreThanOrEqual(
          sub(new Date(filters.registered_start), { days: 1 }),
        ),
      };
    } else if (filters.registered_end) {
      where = {
        ...where,
        registered_at: LessThanOrEqual(
          add(new Date(filters.registered_end), { days: 1 }),
        ),
      };
    }

    if (filterRoles.length) {
      where = {
        ...where,
        entity_role: In(filterRoles),
      };
    }

    if (filterStatuses.length) {
      if (filterStatuses.includes('invited')) {
        if (where.registered_at) {
          where = {
            ...where,
            registered_at: And(IsNull(), where.registered_at),
          };

          wheres.push(where);
        } else {
          wheres.push({
            ...where,
            registered_at: IsNull(),
          });
        }
      }

      if (filterStatuses.includes('registered')) {
        if (where.registered_at) {
          where = {
            ...where,
            registered_at: And(Not(IsNull()), where.registered_at),
          };

          wheres.push(where);
        } else {
          wheres.push({
            ...where,
            registered_at: Not(IsNull()),
          });
        }
      }
    }

    if (!wheres.length) wheres.push(where);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    const records = await this.userRepository.find({
      where: wheres,
      select: {
        id: true,
        created_at: true,
        username: true,
        registered_at: true,
        entity_role: true,
      },
      order,
      skip,
      take: limit,
    });

    return records;
  }

  async countUsers(
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    filters: UsersFiltersDto,
  ): Promise<number> {
    const filterRoles =
      filters.roles
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean) || [];
    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    let where: any = { id: Not(session.user.id) };
    const wheres = [];

    if (filters.search) {
      where = {
        ...where,
        username: ILike(`%${filters.search.toLowerCase()}%`),
      };
    }

    if (filters.registered_start && filters.registered_end) {
      where = {
        ...where,
        registered_at: Between(
          new Date(filters.registered_start),
          new Date(filters.registered_end),
        ),
      };
    } else if (filters.registered_start) {
      where = {
        ...where,
        registered_at: MoreThanOrEqual(new Date(filters.registered_start)),
      };
    } else if (filters.registered_end) {
      where = {
        ...where,
        registered_at: LessThanOrEqual(new Date(filters.registered_end)),
      };
    }

    if (filterRoles.length) {
      where = {
        ...where,
        entity_role: In(filterRoles),
      };
    }

    if (filterStatuses.length) {
      if (filterStatuses.includes('invited')) {
        if (where.registered_at) {
          where = {
            ...where,
            registered_at: And(IsNull(), where.registered_at),
          };

          wheres.push(where);
        } else {
          wheres.push({
            ...where,
            registered_at: IsNull(),
          });
        }
      }

      if (filterStatuses.includes('registered')) {
        if (where.registered_at) {
          where = {
            ...where,
            registered_at: And(Not(IsNull()), where.registered_at),
          };

          wheres.push(where);
        } else {
          wheres.push({
            ...where,
            registered_at: Not(IsNull()),
          });
        }
      }
    }

    if (!wheres.length) wheres.push(where);

    return this.userRepository.count({ where: wheres });
  }

  async inviteUser(body: InvitedUserDto): Promise<void> {
    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new UnauthorizedException('Invalid role');

    switch (body.role) {
      case 'admin': {
        await this.inviteAdmin(body);
        break;
      }
      case 'agency': {
        await this.inviteAgency(body);
        break;
      }
      case 'developer': {
        // todo: should sync with zoho
        await this.inviteDeveloper(body);
        break;
      }
    }
  }

  async inviteAdmin(body: InvitedUserDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'admin' },
    });

    if (user) throw new UnauthorizedException('user already exists');

    const password = generatePassword();
    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, adminRepository } =
          this.transactionalRepositories(entityManager);

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'admin',
        });

        await adminRepository.save({ user: invitedUser });

        const emailTemplate = {
          subject: 'You are invited as an Admin of Softpatch',
          to: invitedUser.username,
          html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
          <div style="text-align:center"><a href="${process.env.APP_FRONTEND_ADMIN_URI}/signin?uid=${encodeURIComponent(invitedUser.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a></div>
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

  async inviteAgency(body: InvitedUserDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'agency' },
    });

    if (user) throw new UnauthorizedException('user already exists');

    const password = generatePassword();
    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, agencyRepository } =
          this.transactionalRepositories(entityManager);

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'agency',
        });

        await agencyRepository.save({ user: invitedUser });

        const emailTemplate = {
          subject: 'You are invited as an Agency of Softpatch',
          to: invitedUser.username,
          html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
          <div style="text-align:center"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/signin?uid=${encodeURIComponent(invitedUser.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a></div>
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

  async inviteDeveloper(body: InvitedUserDto): Promise<void> {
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

        // todo: should sync with zoho

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'developer',
        });

        await developerRepository.save({ user: invitedUser });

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
      authRepository: this.authRepository.transactional(entityManager),
      adminRepository: this.adminRepository.transactional(entityManager),
      agencyRepository: this.agencyRepository.transactional(entityManager),
      developerRepository:
        this.developerRepository.transactional(entityManager),
    };
  }
}
