import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CertificationDto,
  DeveloperDto,
  EducationDto,
  ExperienceDto,
  ProjectDto,
} from './agency.dtos';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { DeveloperProfileRepository } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationRepository } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationRepository } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceRepository } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectRepository } from 'src/entities/developer/developer_project.entity';

@Injectable()
export class AgencyDeveloperProfileService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly developerProfileRepository: DeveloperProfileRepository,
    private readonly developerEducationRepository: DeveloperEducationRepository,
    private readonly developerCertificationRepository: DeveloperCertificationRepository,
    private readonly developerExperienceRepository: DeveloperExperienceRepository,
    private readonly developerProjectRepository: DeveloperProjectRepository,
    private readonly entityTransactionService: EntityTransactionService,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async saveProfile(
    id: DeveloperEntity['id'],
    body: DeveloperDto,
  ): Promise<void> {
    const entity = await this.developerRepository.findOne({
      where: { id },
      relations: { profile: true, user: true },
    });

    if (!entity) throw new NotFoundException('Developer not found');

    const user = entity.user;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          developerEducationRepository,
          developerCertificationRepository,
          developerExperienceRepository,
          developerProjectRepository,
          developerProfileRepository,
        } = this.transactionalRepositories(entityManager);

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
          setting_status: body.profile.setting_status,
          setting_location: body.profile.setting_location,
          setting_work_setup: body.profile.setting_work_setup,
          setting_employment_status: body.profile.setting_employment_status,
          setting_start_work_hours: body.profile.setting_start_work_hours,
          setting_end_work_hours: body.profile.setting_end_work_hours,
          setting_start_work_date: body.profile.setting_start_work_date,
          draft: body.profile.draft,
        };

        if (entity.profile?.id)
          await developerProfileRepository.update(
            { id: entity.profile.id },
            profile,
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
    repository: DeveloperEducationRepository,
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
    repository: DeveloperCertificationRepository,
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
    repository: DeveloperExperienceRepository,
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
    repository: DeveloperProjectRepository,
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

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      developerRepository:
        this.developerRepository.transactional(entityManager),
      developerProfileRepository:
        this.developerProfileRepository.transactional(entityManager),
      developerEducationRepository:
        this.developerEducationRepository.transactional(entityManager),
      developerCertificationRepository:
        this.developerCertificationRepository.transactional(entityManager),
      developerExperienceRepository:
        this.developerExperienceRepository.transactional(entityManager),
      developerProjectRepository:
        this.developerProjectRepository.transactional(entityManager),
    };
  }
}
