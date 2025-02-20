import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CertificationDto,
  DeveloperDto,
  EducationDto,
  ExperienceDto,
  ProjectDto,
} from './agency.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { DeveloperProfileRepository } from 'src/repositories/developer/developer_profile.repository';
import { DeveloperEducationRepository } from 'src/repositories/developer/developer_education.repository';
import { DeveloperCertificationRepository } from 'src/repositories/developer/developer_certification.repository';
import { DeveloperExperienceRepository } from 'src/repositories/developer/developer_experience.repository';
import { DeveloperProjectRepository } from 'src/repositories/developer/developer_project.repository';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';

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
  ) {}

  async saveProfile(
    id: DeveloperEntity['id'],
    body: DeveloperDto,
  ): Promise<void> {
    const entity = await this.developerRepository.findOne({ where: { id } });

    if (!entity) throw new NotFoundException('Developer not found');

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

        await developerProfileRepository.save({
          name: body.profile.name,
          age: body.profile.age,
          country: body.profile.country,
          job_title: body.profile.job_title,
          years_of_experience: body.profile.years_of_experience,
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
          developer: entity,
        });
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
      await repository.save({
        ...experience,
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
