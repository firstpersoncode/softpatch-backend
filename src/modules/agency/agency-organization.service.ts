import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import {
  EntityManager,
  Like,
  FindOptionsWhere,
  Not,
  FindOptionsOrder,
  In,
} from 'typeorm';
import {
  OrganizationEntity,
  OrganizationRepository,
} from 'src/entities/organization/organization.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyRoleRepository } from 'src/entities/agency/agency_role.entity';

@Injectable()
export class AgencyOrganizationService {
  constructor(
    private readonly agencyRepository: AgencyRepository,
    private readonly agencyRoleRepository: AgencyRoleRepository,
    private readonly organizationRepository: OrganizationRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  async getOrganization(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<OrganizationEntity> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }
    return organization;
  }

  async createOrganization(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    organization: {
      name: string;
      website?: string;
      description?: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    await this.entityTransactionService.transaction(async (entityManager) => {
      const { organizationRepository, agencyRepository } =
        this.transactionalRepositories(entityManager);

      const newOrganization = await organizationRepository.save({
        name: organization.name,
        website: organization.website,
        description: organization.description,
        founder: agency,
      });

      await agencyRepository.update(agency.id, {
        organization: newOrganization,
      });
    });
  }

  async updateOrganization(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    _organization: {
      name: string;
      website?: string;
      description?: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const { organizationRepository } =
        this.transactionalRepositories(entityManager);

      await organizationRepository.update(organization.id, {
        name: _organization.name,
        website: _organization.website,
        description: _organization.description,
      });
    });
  }

  async getMembers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    filters: {
      search?: string;
      page?: number;
      limit?: number;
      sort?: string;
      sortBy?: string;
      role?: 'leader' | 'manager' | 'recruiter' | 'member';
    },
  ): Promise<AgencyEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      return [];
    }

    const where: FindOptionsWhere<AgencyEntity> = {
      id: Not(agency.id),
      organization: {
        id: organization.id,
      },
    };

    if (filters.role) {
      where.roles = {
        role: filters.role,
      };
    }

    const wheres: FindOptionsWhere<AgencyEntity>[] = [];

    if (filters.search) {
      wheres.push({
        ...where,
        profile: {
          contact_name: Like(`%${filters.search}%`),
        },
      });
      wheres.push({
        ...where,
        profile: {
          contact_email: Like(`%${filters.search}%`),
        },
      });
      wheres.push({
        ...where,
        user: {
          username: Like(`%${filters.search}%`),
        },
      });
    }

    // const isSortByStatus = filters.sortBy === 'contact_name';
    const sortBy = filters.sortBy || 'contact_name';
    const sortRelation = sortBy === 'username' ? 'user' : 'profile';
    const sortDirection = filters.sort || 'ASC';

    const order: FindOptionsOrder<AgencyEntity> = {
      [sortRelation]: {
        [sortBy]: sortDirection,
      },
    };

    const take = filters.limit || 10;
    const skip = (filters.page || 0) * take;

    const members = await this.agencyRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        user: true,
        profile: true,
        roles: true,
      },
      order,
      take,
      skip,
    });

    // delete passwords
    members.forEach((member) => {
      delete member.user.password;
    });

    return members;
  }

  async countMembers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    filters: {
      search?: string;
      role?: 'leader' | 'manager' | 'recruiter' | 'member';
    },
  ): Promise<number> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      return 0;
    }

    const where: FindOptionsWhere<AgencyEntity> = {
      id: Not(agency.id),
      organization: {
        id: organization.id,
      },
    };

    if (filters.role) {
      where.roles = {
        role: filters.role,
      };
    }

    const wheres: FindOptionsWhere<AgencyEntity>[] = [];

    if (filters.search) {
      wheres.push({
        ...where,
        profile: {
          contact_name: Like(`%${filters.search}%`),
        },
      });
      wheres.push({
        ...where,
        profile: {
          contact_email: Like(`%${filters.search}%`),
        },
      });
      wheres.push({
        ...where,
        user: {
          username: Like(`%${filters.search}%`),
        },
      });
    }

    const count = await this.agencyRepository.count({
      where: wheres.length > 0 ? wheres : where,
    });

    return count;
  }

  async inviteMember(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    body: {
      username: string;
      role: 'manager' | 'recruiter' | 'member';
    },
  ): Promise<void> {
    if ((body.role as any) === 'leader') {
      throw new BadRequestException('Cannot invite leader role');
    }

    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const member = await this.agencyRepository.findOne({
      where: {
        user: {
          username: body.username,
        },
      },
      relations: {
        organization: true,
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    if (!!member.organization) {
      throw new BadRequestException('Member already in the organization');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const { agencyRepository, agencyRoleRepository } =
        this.transactionalRepositories(entityManager);

      await agencyRoleRepository.delete({
        agency: {
          id: member.id,
        },
        role: In(['member', 'recruiter', 'manager', 'leader']),
      });

      await agencyRoleRepository.save({
        role: body.role,
        agency: member,
      });

      await agencyRepository.update(member.id, {
        organization,
      });
    });

    const emailTemplate = {
      subject: `You have been invited to join an organization`,
      to: body.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">${organization.name} has invited you to join their organization.</p>
      <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      console.error(err.message);
    }
  }

  async updateMemberRole(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    agencyId: AgencyEntity['id'],
    roles: {
      role: 'manager' | 'recruiter' | 'member';
    }[],
  ): Promise<void> {
    if (roles.length === 0) {
      throw new BadRequestException('Roles cannot be empty');
    }

    if (roles.some((role: any) => role.role === 'leader')) {
      throw new BadRequestException('Cannot have leader role');
    }

    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const member = await this.agencyRepository.findOne({
      where: {
        id: agencyId,
        organization: {
          id: organization.id,
          founder: {
            id: Not(agencyId),
          },
        },
      },
      relations: {
        organization: {
          founder: true,
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    // if (member.organization.founder.id === Number(agencyId)) {
    //   throw new BadRequestException('Cannot update role of founder');
    // }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const { agencyRoleRepository } =
        this.transactionalRepositories(entityManager);

      await agencyRoleRepository.delete({
        agency: {
          id: agencyId,
        },
      });

      for (const role of roles) {
        await agencyRoleRepository.save({
          role: role.role,
          agency: member,
        });
      }
    });
  }

  async removeMember(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    agencyIds: AgencyEntity['id'][],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const { agencyRepository, agencyRoleRepository } =
        this.transactionalRepositories(entityManager);

      for (const agencyId of agencyIds) {
        await agencyRoleRepository.delete({
          agency: {
            id: agencyId,
          },
        });

        await agencyRepository.update(
          {
            id: agencyId,
            organization: {
              id: organization.id,
              founder: {
                id: Not(agencyId),
              },
            },
          },
          { organization: null },
        );
      }
    });
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      organizationRepository:
        this.organizationRepository.transactional(entityManager),
      agencyRepository: this.agencyRepository.transactional(entityManager),
      agencyRoleRepository:
        this.agencyRoleRepository.transactional(entityManager),
    };
  }
}
