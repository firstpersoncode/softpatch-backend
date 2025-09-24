import { Injectable, UnauthorizedException } from '@nestjs/common';
import { In } from 'typeorm';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DevelopersFiltersDto, InvitedDeveloperDto } from '../agency.dtos';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { ResendService } from 'src/services/resend.service';
import {
  OrganizationDeveloperProfileEntity,
  OrganizationDeveloperProfileRepository,
} from 'src/entities/organization/organization_developer_profile.entity';
import { JWTService } from 'src/services/jwt.service';
import { TokenEntity } from 'src/entities/token.entity';
import { addDays } from 'date-fns';

@Injectable()
export class AgencyDevelopersService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly resendService: ResendService,
    private readonly organizationProfileRepository: OrganizationDeveloperProfileRepository,
    private readonly jwtService: JWTService,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async getDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: DeveloperEntity['id'],
  ): Promise<
    DeveloperEntity & {
      org_profile?: OrganizationDeveloperProfileEntity | null | undefined;
    }
  > {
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

    let orgProfile = null;
    if (!!developer) {
      orgProfile = await this.organizationProfileRepository.findOne({
        where: {
          organization: { id: organization.id },
          developer: { id: developer.id },
        },
        relations: {
          skills: { framework: true },
        },
      });
    }

    return { ...developer, org_profile: orgProfile };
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

    let token: string;
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const userRepository = entityManager.getRepository(UserEntity);
        const developerRepository =
          entityManager.getRepository(DeveloperEntity);
        const tokenRepository = entityManager.getRepository(TokenEntity);

        if (isNewUser) {
          // password = generatePassword();
          // const encryptedPassword = await encodePassword(password);

          user = (await userRepository.save({
            username: body.username,
            password: '',
            entity_role: 'developer',
          })) as UserEntity<DeveloperEntity>;

          developer = await developerRepository.save({
            user,
          });
        } else {
          if (!user.last_login_at) {
            isNewUser = true;
            // password = generatePassword();
            // const encryptedPassword = await encodePassword(password);
            // await userRepository.update(
            //   { id: user.id },
            //   { password: encryptedPassword },
            // );
          }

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

        const now = new Date();

        const password = generatePassword();
        const encryptedPassword = await encodePassword(password);

        const savedToken = await tokenRepository.save({
          user,
          key: 'invitation',
          value: encryptedPassword,
          expired_at: addDays(now, 1),
          ownerRef: organization.id,
        });

        const maxAge = 60 * 60 * 24;

        token = this.jwtService.createToken(
          {
            payload: {
              id: savedToken.id,
              user: user.id,
              organization: organization.id,
              value: password,
            },
          },
          maxAge,
        );
      },
    );

    const emailTemplate = {
      subject: `${organization.name} invited you to be part of their team`,
      to: user.username,
      html: {
        header: `You are invited to be a team member of ${organization.name}!`,
        body: `
        <p style="text-align:center;">Accept the invitation by clicking the button below:</p>
        ${isNewUser ? `<p style="text-align:center;">You can set up your new password if you don't have one.</p>` : ''}

        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/invitation?token=${token}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Accept Invitation</button></a></div>
        `,
        banner: 'invitation.png',
      },
    };

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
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

    const users = (await this.userRepository.find({
      where: {
        id: In(userIds),
        entity_role: 'developer',
      },
    })) as UserEntity<DeveloperEntity>[];

    if (!users.length)
      throw new UnauthorizedException('No developer to reinvite');

    const reinvitedUsers: Array<
      UserEntity<DeveloperEntity> & {
        token: string;
        isNewUser: boolean;
      }
    > = [];

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const developerRepository =
          entityManager.getRepository(DeveloperEntity);
        const tokenRepository = entityManager.getRepository(TokenEntity);

        for (const user of users) {
          let isNewUser = false;
          const developer = await developerRepository.findOne({
            where: {
              user: { id: user.id },
              organizations: { id: organization.id },
            },
          });

          if (!developer) {
            continue;
          }

          if (!user.last_login_at) {
            isNewUser = true;
          }

          const now = new Date();

          const password = generatePassword();
          const encryptedPassword = await encodePassword(password);

          const savedToken = await tokenRepository.save({
            user,
            key: 'invitation',
            value: encryptedPassword,
            expired_at: addDays(now, 1),
            ownerRef: organization.id,
          });

          const maxAge = 60 * 60 * 24;

          const token = this.jwtService.createToken(
            {
              payload: {
                id: savedToken.id,
                user: user.id,
                organization: organization.id,
                value: password,
              },
            },
            maxAge,
          );

          reinvitedUsers.push({ ...user, token, isNewUser });
        }
      },
    );

    if (!reinvitedUsers.length) return;

    for (const reinvitedUser of reinvitedUsers) {
      const emailTemplate = {
        subject: `${organization.name} invited you to be part of their team`,
        to: reinvitedUser.username,
        html: {
          header: `You are invited to be a team member of ${organization.name}!`,
          body: `
        <p style="text-align:center;">Accept the invitation by clicking the button below:</p>
        ${reinvitedUser.isNewUser ? `<p style="text-align:center;">You can set up your new password if you don't have one.</p>` : ''}

        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/invitation?token=${reinvitedUser.token}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Accept Invitation</button></a></div>
        `,
          banner: 'invitation.png',
        },
      };
      try {
        await this.resendService.send(emailTemplate);
      } catch (err) {
        console.error(err.message);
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
          const developerRepository =
            entityManager.getRepository(DeveloperEntity);

          developer.organizations = developer.organizations.filter(
            (r) => r.id !== organization.id,
          );

          await developerRepository.save(developer);
        },
      );
    }
  }
}
