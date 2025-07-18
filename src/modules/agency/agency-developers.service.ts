import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DevelopersFiltersDto, InvitedDeveloperDto } from './agency.dtos';
import { OrganizationRepository } from 'src/entities/organization/organization.entity';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';

@Injectable()
export class AgencyDevelopersService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
    private readonly organizationRepository: OrganizationRepository,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async getDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: DeveloperEntity['id'],
  ): Promise<DeveloperEntity> {
    const entity = session.user.entity;
    const organization = entity.organization;

    if (!organization) return null;

    const developer = await this.developerRepository.findOne({
      where: { id, organizations: { id: organization.id } },
      relations: {
        user: true,
        profile: true,
        organizations: { founder: { profile: true } },
        certifications: true,
        educations: true,
        experiences: { frameworks: true },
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
    const entity = session.user.entity;
    const organization = entity.organization;

    if (!organization) return [];

    const query = this.developerRepository
      .createQueryBuilder('developer')
      .select([
        'developer.id',
        'developer.created_at',
        'developer.zoho_ref',
        'user.id',
        'user.username',
        'user.created_at',
        'user.registered_at',
        'profile.id',
        'profile.name',
        'profile.job_title',
        'profile.draft',
        'organization.id',
        'organization.created_at',
      ])
      .leftJoin('developer.user', 'user')
      .leftJoin('developer.profile', 'profile')
      .leftJoin('developer.organizations', 'organization');

    let where: string = 'organization.id = :organizationId';
    let params: any = { organizationId: organization.id };

    if (filters.search) {
      where +=
        ' AND (LOWER(user.username) LIKE :search OR LOWER(profile.name) LIKE :search OR LOWER(profile.job_title) LIKE :search)';
      params = { ...params, search: `%${filters.search.toLowerCase()}%` };
    }

    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    if (filterStatuses.length) {
      if (
        filterStatuses.includes('accepted') &&
        filterStatuses.includes('invited')
      ) {
        // ignore this filters
      } else if (filterStatuses.includes('accepted')) {
        where += ' AND user.registered_at IS NOT NULL';
      } else if (filterStatuses.includes('invited')) {
        where += ' AND user.registered_at IS NULL';
      }
    }

    const filterProfileStatuses =
      filters.profileStatuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    if (filterProfileStatuses.length) {
      const profileStatusConditions = {
        created: 'profile.draft = false',
        draft: 'profile.draft = true',
        empty: 'profile.id IS NULL',
      };

      const activeProfileStatuses = filterProfileStatuses.filter(
        (status) => profileStatusConditions[status],
      );

      if (activeProfileStatuses.length && activeProfileStatuses.length < 3) {
        const conditions = activeProfileStatuses
          .map((status) => profileStatusConditions[status])
          .join(' OR ');
        where += ` AND (${conditions})`;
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
        : 'developer.created_at'
      : 'developer.created_at';
    const sortDirection = filters.sort || 'ASC';
    query.orderBy(
      // sortBy === 'profile.draft'
      //   ? `(CASE WHEN "profile_draft" IS NULL THEN 1 ELSE 0 END)`
      //   : sortBy,
      sortBy,
      sortDirection,
      isSortByStatus
        ? sortDirection === 'ASC'
          ? 'NULLS FIRST'
          : 'NULLS LAST'
        : 'NULLS LAST',
    );

    return query.getMany();
  }

  async countDevelopers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    filters: DevelopersFiltersDto,
  ): Promise<number> {
    const entity = session.user.entity;
    const organization = entity.organization;

    if (!organization) return 0;

    const query = this.developerRepository
      .createQueryBuilder('developer')
      .select([
        'developer.id',
        'developer.created_at',
        'developer.zoho_ref',
        'user.id',
        'user.username',
        'user.created_at',
        'user.registered_at',
        'profile.id',
        'profile.name',
        'profile.job_title',
        'profile.draft',
        'organization.id',
        'organization.created_at',
      ])
      .leftJoin('developer.user', 'user')
      .leftJoin('developer.profile', 'profile')
      .leftJoin('developer.organizations', 'organization');

    let where: string = 'organization.id = :organizationId';
    let params: any = { organizationId: organization.id };

    if (filters.search) {
      where +=
        ' AND (LOWER(user.username) LIKE :search OR LOWER(profile.name) LIKE :search OR LOWER(profile.job_title) LIKE :search)';
      params = { ...params, search: `%${filters.search.toLowerCase()}%` };
    }

    const filterStatuses =
      filters.statuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    if (filterStatuses.length) {
      if (
        filterStatuses.includes('accepted') &&
        filterStatuses.includes('invited')
      ) {
        // ignore this filters
      } else if (filterStatuses.includes('accepted')) {
        where += ' AND user.registered_at IS NOT NULL';
      } else if (filterStatuses.includes('invited')) {
        where += ' AND user.registered_at IS NULL';
      }
    }

    const filterProfileStatuses =
      filters.profileStatuses
        ?.split?.(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .sort() || [];

    if (filterProfileStatuses.length) {
      const profileStatusConditions = {
        created: 'profile.draft = false',
        draft: 'profile.draft = true',
        empty: 'profile.id IS NULL',
      };

      const activeProfileStatuses = filterProfileStatuses.filter(
        (status) => profileStatusConditions[status],
      );

      if (activeProfileStatuses.length && activeProfileStatuses.length < 3) {
        const conditions = activeProfileStatuses
          .map((status) => profileStatusConditions[status])
          .join(' OR ');
        where += ` AND (${conditions})`;
      }
    }

    query.where(where, params);

    // const page = parseInt(filters.page || '0');
    // const limit = parseInt(filters.limit || '10');
    // const skip = page * limit;

    // query.skip(skip).take(limit);

    return query.getCount();
  }

  async inviteDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    body: InvitedDeveloperDto,
  ): Promise<void> {
    const entity = session.user.entity;
    const organization = entity.organization;

    if (!organization) throw new UnauthorizedException('No organization');

    let isNewUser = true;
    let user: UserEntity<DeveloperEntity>;
    let developer: DeveloperEntity;

    user = (await this.userRepository.findOne({
      where: {
        username: body.username,
        entity_role: 'developer',
        // agency: Not(IsNull()),
      },
    })) as UserEntity<DeveloperEntity>;

    if (user) {
      isNewUser = false;
      developer = await this.developerRepository.findOne({
        where: {
          user: { id: user.id },
        },
        relations: {
          organizations: true,
        },
      });

      if (
        developer &&
        developer.organizations?.length > 0 &&
        developer.organizations.some((r) => r.id === organization.id)
      ) {
        throw new UnauthorizedException('User already invited');
      }
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, developerRepository } =
          this.transactionalRepositories(entityManager);

        let password: string;

        if (!user) {
          password = generatePassword();
          const encryptedPassword = await encodePassword(password);

          user = (await userRepository.save({
            username: body.username,
            password: encryptedPassword,
            entity_role: 'developer',
          })) as UserEntity<DeveloperEntity>;

          developer = await developerRepository.save({
            user,
          });
        } else {
          if (!developer) {
            developer = await developerRepository.save({
              user,
            });
          }
        }

        developer.organizations = [
          ...(developer.organizations || []),
          organization,
        ];

        await developerRepository.save(developer);

        // await organizationRepository.update(
        //   { id: organization.id },
        //   { developers: [...(organization.developers || []), developer] },
        // );

        // const zoho_ref = await this.zohoMiddlewareService.createContact({
        //   ...newDeveloper,
        //   user: invitedUser as UserEntity<DeveloperEntity>,
        //   agency: session.user.entity,
        // });

        // await developerRepository.update({ id: newDeveloper.id }, { zoho_ref });

        const emailTemplate = {
          subject: `${entity.profile.company_name} invited you to be part of their team`,
          to: user.username,
          html: `
          <div style="text-align: left;">
            <span style="vertical-align: middle;">
              <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
            </span>
            <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
          </div>
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited to be a team member of ${entity.profile.company_name}!</p>
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
          <p style="text-align:center;">Use the following credentials to sign up.</p>
          <p style="text-align:center;">Email: <strong style="font-size: 18px;">${user.username}</strong></p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${isNewUser ? password : 'If you forgot your password, use the "Forgot Password" feature in the sign in page to reset it.'}</strong></p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/signin?uid=${encodeURIComponent(user.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Sign up here</button></a></div>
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

  async reinviteDevelopers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    userIds: UserEntity<DeveloperEntity>['id'][],
  ): Promise<void> {
    const entity = session.user.entity;
    const organization = entity.organization;

    if (!organization) throw new UnauthorizedException('No organization');

    const users = await this.userRepository.find({
      where: { id: In(userIds), entity_role: 'developer' },
    });

    if (!users.length)
      throw new UnauthorizedException('No developer to reinvite');

    for (const user of users) {
      const invitedUser = user;
      const developer = await this.developerRepository.findOne({
        where: {
          user: { id: invitedUser.id },
          organizations: { id: organization.id },
        },
      });

      if (!developer) {
        continue;
      }

      const emailTemplate = {
        subject: `${entity.profile.company_name} invited you to be part of their team`,
        to: invitedUser.username,
        html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <p style="text-align:center;font-size:24px;font-weight:600;">You are invited to be a team member of ${entity.profile.company_name}!</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
        <p style="text-align:center;">Use the following credentials to sign up.</p>
        <p style="text-align:center;">Email: <strong style="font-size: 18px;">${invitedUser.username}</strong></p>
        <p style="text-align:center;">Password: <strong style="font-size: 18px;">If you forgot your password, use the "Forgot Password" feature in the sign in page to reset it.</strong></p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/signin?uid=${encodeURIComponent(
          invitedUser.username,
        )}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Sign up here</button></a></div>
        `,
      };
      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
      } catch (err) {
        throw new InternalServerErrorException(err.message);
      }
    }
  }

  async deleteDevelopers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    userIds: UserEntity<DeveloperEntity>['id'][],
  ): Promise<void> {
    const entity = session.user.entity;
    const organization = entity.organization;

    if (!organization) throw new UnauthorizedException('No organization');

    const users = await this.userRepository.find({
      where: { id: In(userIds), entity_role: 'developer' },
    });
    if (!users.length)
      throw new UnauthorizedException('No developer to delete');
    for (const user of users) {
      const developer = await this.developerRepository.findOne({
        where: {
          user: { id: user.id },
          organizations: { id: organization.id },
        },
        relations: {
          organizations: true,
        },
      });

      if (!developer) continue;

      await this.entityTransactionService.transaction<void>(
        async (entityManager) => {
          const { developerRepository } =
            this.transactionalRepositories(entityManager);

          developer.organizations = developer.organizations.filter(
            (r) => r.id !== organization.id,
          );

          await developerRepository.save(developer);
        },
      );
    }
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
      developerRepository:
        this.developerRepository.transactional(entityManager),
      organizationRepository:
        this.organizationRepository.transactional(entityManager),
    };
  }
}
