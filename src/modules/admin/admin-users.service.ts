import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { AdminEntity, AdminRepository } from 'src/entities/admin/admin.entity';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { InvitedUserDto, UsersFiltersDto } from './admin.dtos';
import { AVAILABLE_ROLES } from 'src/utils/const';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { add, sub } from 'date-fns';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { AuthRepository } from 'src/entities/auth.entity';
import { ClientEntity } from 'src/entities/client/client.entity';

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
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async getUsers(
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    filters: UsersFiltersDto,
  ): Promise<
    UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>[]
  > {
    const query = this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.created_at',
        'user.username',
        'user.registered_at',
        'user.entity_role',
      ]);

    let where: string = 'user.id != :id';
    let params: any = { id: session.user.id };

    if (filters.search) {
      where += ' AND LOWER(user.username) LIKE :search';
      params = { ...params, search: `%${filters.search.toLowerCase()}%` };
    }

    if (filters.registered_start && filters.registered_end) {
      where += ' AND user.registered_at BETWEEN :start AND :end';
      params = {
        ...params,
        start: sub(new Date(filters.registered_start), { days: 1 }),
        end: add(new Date(filters.registered_end), { days: 1 }),
      };
    } else if (filters.registered_start) {
      where += ' AND user.registered_at >= :start';
      params = {
        ...params,
        start: sub(new Date(filters.registered_start), { days: 1 }),
      };
    } else if (filters.registered_end) {
      where += ' AND user.registered_at <= :end';
      params = {
        ...params,
        end: add(new Date(filters.registered_end), { days: 1 }),
      };
    }

    const filterRoles =
      filters.roles
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean) || [];

    if (filterRoles.length) {
      where += ' AND user.entity_role IN (:...roles)';
      params = { ...params, roles: filterRoles };
    }

    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    if (filterStatuses.length) {
      if (
        filterStatuses.includes('invited') &&
        filterStatuses.includes('registered')
      ) {
        // ignore filters
      } else if (filterStatuses.includes('invited')) {
        where += ' AND user.registered_at IS NULL';
      } else if (filterStatuses.includes('registered')) {
        where += ' AND user.registered_at IS NOT NULL';
      }
    }

    query.where(where, params);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    query.skip(skip).take(limit);

    const isSortByStatus = filters.sortBy === 'status';
    const sortBy = filters.sortBy
      ? !isSortByStatus
        ? filters.sortBy
        : 'user.registered_at'
      : 'user.created_at';
    const sortDirection = filters.sort || 'ASC';
    query.orderBy(
      sortBy,
      sortDirection,
      isSortByStatus
        ? sortDirection === 'ASC'
          ? 'NULLS FIRST'
          : 'NULLS LAST'
        : 'NULLS LAST',
    );

    return query.getMany();

    // const res = [];
    // const users = await query.getMany();

    // for (const user of users) {
    //   if (user.entity_role === 'developer') {
    //     const entity = await this.developerRepository.findOne({
    //       where: { user: { id: user.id } },
    //       select: { id: true, zoho_ref: true },
    //     });
    //     user.entity = entity;
    //   }

    //   if (user.entity_role === 'agency') {
    //     const entity = await this.agencyRepository.findOne({
    //       where: { user: { id: user.id } },
    //       select: { id: true },
    //     });
    //     user.entity = entity;
    //   }

    //   if (user.entity_role === 'admin') {
    //     const entity = await this.adminRepository.findOne({
    //       where: { user: { id: user.id } },
    //       select: { id: true },
    //     });
    //     user.entity = entity;
    //   }

    //   res.push(user);
    // }

    // return res;
  }

  async countUsers(
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    filters: UsersFiltersDto,
  ): Promise<number> {
    const query = this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.created_at',
        'user.username',
        'user.registered_at',
        'user.entity_role',
      ]);

    let where: string = 'user.id != :id';
    let params: any = { id: session.user.id };

    if (filters.search) {
      where += ' AND LOWER(user.username) LIKE :search';
      params = { ...params, search: `%${filters.search.toLowerCase()}%` };
    }

    if (filters.registered_start && filters.registered_end) {
      where += ' AND user.registered_at BETWEEN :start AND :end';
      params = {
        ...params,
        start: sub(new Date(filters.registered_start), { days: 1 }),
        end: add(new Date(filters.registered_end), { days: 1 }),
      };
    } else if (filters.registered_start) {
      where += ' AND user.registered_at >= :start';
      params = {
        ...params,
        start: sub(new Date(filters.registered_start), { days: 1 }),
      };
    } else if (filters.registered_end) {
      where += ' AND user.registered_at <= :end';
      params = {
        ...params,
        end: add(new Date(filters.registered_end), { days: 1 }),
      };
    }

    const filterRoles =
      filters.roles
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean) || [];

    if (filterRoles.length) {
      where += ' AND user.entity_role IN (:...roles)';
      params = { ...params, roles: filterRoles };
    }

    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    if (filterStatuses.length) {
      if (
        filterStatuses.includes('invited') &&
        filterStatuses.includes('registered')
      ) {
        // ignore filters
      } else if (filterStatuses.includes('invited')) {
        where += ' AND user.registered_at IS NULL';
      } else if (filterStatuses.includes('registered')) {
        where += ' AND user.registered_at IS NOT NULL';
      }
    }

    query.where(where, params);

    return query.getCount();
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

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'developer',
        });

        const newDeveloper = await developerRepository.save({
          user: invitedUser,
        });

        // const zoho_ref = await this.zohoMiddlewareService.createContact({
        //   ...newDeveloper,
        //   user: invitedUser as UserEntity<DeveloperEntity>,
        // });

        // await developerRepository.update({ id: newDeveloper.id }, { zoho_ref });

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

  async resendInvite(body: InvitedUserDto[]): Promise<void> {
    const users = body;

    if (!users.length) throw new UnauthorizedException('users not found');

    for (const u of users) {
      const user = await this.userRepository.findOne({
        where: { username: u.username, entity_role: u.role },
      });

      if (!user) throw new UnauthorizedException('user not found');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      await this.entityTransactionService.transaction<void>(
        async (entityManager) => {
          const { userRepository, sessionRepository } =
            this.transactionalRepositories(entityManager);

          await sessionRepository.delete({ user: { id: user.id } });

          await userRepository.update(
            { id: user.id },
            { password: encryptedPassword },
          );

          const emailTemplate = {
            subject: 'You are invited as a Developer of Softpatch',
            to: user.username,
            html: `
            <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
            <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
            <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
            <div style="text-align:center"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/signin?uid=${encodeURIComponent(user.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a></div>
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
