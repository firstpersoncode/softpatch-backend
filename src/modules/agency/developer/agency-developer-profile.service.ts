import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CertificationDto,
  DeveloperDto,
  EducationDto,
  ExperienceDto,
  ProjectDto,
} from '../agency.dtos';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { Repository } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import {
  OrganizationDeveloperProfileEntity,
  OrganizationDeveloperProfileRepository,
} from 'src/entities/organization/organization_developer_profile.entity';
import { OrganizationDeveloperSkillEntity } from 'src/entities/organization/organization_developer_skill.entity';

@Injectable()
export class AgencyDeveloperProfileService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly organizationProfileRepository: OrganizationDeveloperProfileRepository,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async saveProfile(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: DeveloperEntity['id'],
    body: DeveloperDto,
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization)
      throw new NotFoundException('Organization not found for this agency');

    const entity = await this.developerRepository.findOne({
      where: { id, organizations: { id: organization.id } },
      relations: { profile: true },
    });

    if (!entity) throw new NotFoundException('Developer not found');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const developerEducationRepository = entityManager.getRepository(
          DeveloperEducationEntity,
        );
        const developerCertificationRepository = entityManager.getRepository(
          DeveloperCertificationEntity,
        );
        const developerExperienceRepository = entityManager.getRepository(
          DeveloperExperienceEntity,
        );
        const developerProjectRepository = entityManager.getRepository(
          DeveloperProjectEntity,
        );
        const developerProfileRepository = entityManager.getRepository(
          DeveloperProfileEntity,
        );

        if (body.educations?.length)
          await this.saveEducations(
            entity,
            developerEducationRepository,
            body.educations,
          );

        if (body.certifications?.length)
          await this.saveCertifications(
            entity,
            developerCertificationRepository,
            body.certifications,
          );

        if (body.experiences?.length)
          await this.saveExperiences(
            entity,
            developerExperienceRepository,
            body.experiences,
          );

        if (body.projects?.length)
          await this.saveProjects(
            entity,
            developerProjectRepository,
            body.projects,
          );

        const profile = {
          name: body.profile.name,
          dob: body.profile.dob ? new Date(body.profile.dob) : undefined,
          age: body.profile.age
            ? Number(body.profile.age)
            : body.profile.dob
              ? new Date().getFullYear() -
                new Date(body.profile.dob).getFullYear()
              : undefined,
          country: body.profile.country,
          job_title: body.profile.job_title,
          years_of_experience: body.profile.years_of_experience
            ? Number(body.profile.years_of_experience)
            : undefined,
          nationality: body.profile.nationality,
          phonenumber: body.profile.phonenumber,
          about: body.profile.about,
          draft: body.profile.draft,
        };

        if (entity.profile?.id)
          await developerProfileRepository.update(
            { id: entity.profile.id },
            { ...profile, updated_at: new Date() },
          );
        else
          await developerProfileRepository.save({
            ...profile,
            developer: entity,
          });

        // if (entity.zoho_ref)
        //   await this.zohoMiddlewareService.updateContact({
        //     ...entity,
        //     ...body,
        //     user,
        //   } as DeveloperEntity);
        // else {
        //   const zoho_ref = await this.zohoMiddlewareService.createContact({
        //     ...entity,
        //     ...body,
        //     user,
        //   } as DeveloperEntity);

        //   await this.developerRepository.update(
        //     { id: entity.id },
        //     {
        //       zoho_ref,
        //     },
        //   );
        // }
      },
    );
  }

  async saveEducations(
    entity: DeveloperEntity,
    repository: Repository<DeveloperEducationEntity>,
    educations: EducationDto[],
  ): Promise<void> {
    await repository.delete({ developer: { id: entity.id } });
    for (const education of educations) {
      await repository.save({
        ...education,
        developer: entity,
      });
    }
  }

  async saveCertifications(
    entity: DeveloperEntity,
    repository: Repository<DeveloperCertificationEntity>,
    certifications: CertificationDto[],
  ): Promise<void> {
    await repository.delete({ developer: { id: entity.id } });
    for (const certification of certifications) {
      await repository.save({
        ...certification,
        developer: entity,
      });
    }
  }

  async saveExperiences(
    entity: DeveloperEntity,
    repository: Repository<DeveloperExperienceEntity>,
    experiences: ExperienceDto[],
  ): Promise<void> {
    await repository.delete({ developer: { id: entity.id } });
    for (const experience of experiences) {
      const frameworks = experience.frameworks.filter((f) => f.id);
      const customFrameworks = experience.frameworks.filter((f) => !f.id);

      await repository.save({
        ...experience,
        frameworks,
        custom_frameworks: customFrameworks,
        developer: entity,
      });
    }
  }

  async saveProjects(
    entity: DeveloperEntity,
    repository: Repository<DeveloperProjectEntity>,
    projects: ProjectDto[],
  ): Promise<void> {
    await repository.delete({ developer: { id: entity.id } });
    for (const project of projects) {
      const frameworks = project.frameworks.filter((f) => f.id);
      const customFrameworks = project.frameworks.filter((f) => !f.id);

      await repository.save({
        ...project,
        frameworks,
        custom_frameworks: customFrameworks,
        developer: entity,
      });
    }
  }

  async saveOrgProfile(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: DeveloperEntity['id'],
    body: {
      location?: string;
      skills?:
        | {
            id?: number;
            name: string;
            created_at?: Date | string;
          }[]
        | null
        | undefined;
    },
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;
    if (!organization)
      throw new NotFoundException('Organization not found for this agency');

    const developer = await this.developerRepository.findOne({
      where: { id, organizations: { id: organization.id } },
    });
    if (!developer) throw new NotFoundException('Developer not found');

    let orgProfile = await this.organizationProfileRepository.findOne({
      where: {
        developer: { id: developer.id },
        organization: { id: organization.id },
      },
    });

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const orgProfileRepo = entityManager.getRepository(
          OrganizationDeveloperProfileEntity,
        );

        const orgSkillRepo = entityManager.getRepository(
          OrganizationDeveloperSkillEntity,
        );

        if (!orgProfile) {
          orgProfile = await orgProfileRepo.save({
            developer,
            organization,
            location: body.location,
          });
        } else {
          await orgProfileRepo.update(
            { id: orgProfile.id },
            {
              location: body.location,
            },
          );
        }

        if (body.skills?.length) {
          await orgSkillRepo.delete({ profile: { id: orgProfile.id } });
          for (const skill of body.skills) {
            await orgSkillRepo.save({
              framework: skill,
              profile: orgProfile,
            });
          }
        }
      },
    );
  }
}
