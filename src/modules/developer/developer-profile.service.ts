import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  CertificationDto,
  DeveloperDto,
  EducationDto,
  ExperienceDto,
  ProjectDto,
} from './developer.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { SessionRepository } from 'src/repositories/session.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { DeveloperProfileRepository } from 'src/repositories/developer/developer_profile.repository';
import { DeveloperEducationRepository } from 'src/repositories/developer/developer_education.repository';
import { DeveloperCertificationRepository } from 'src/repositories/developer/developer_certification.repository';
import { DeveloperExperienceRepository } from 'src/repositories/developer/developer_experience.repository';
import { DeveloperProjectRepository } from 'src/repositories/developer/developer_project.repository';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';

@Injectable()
export class DeveloperProfileService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly developerProfileRepository: DeveloperProfileRepository,
    private readonly developerEducationRepository: DeveloperEducationRepository,
    private readonly developerCertificationRepository: DeveloperCertificationRepository,
    private readonly developerExperienceRepository: DeveloperExperienceRepository,
    private readonly developerProjectRepository: DeveloperProjectRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async saveProfile(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    body: DeveloperDto,
  ): Promise<void> {
    const entity = session.user.entity;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          developerRepository,
          developerEducationRepository,
          developerCertificationRepository,
          developerExperienceRepository,
          developerProjectRepository,
          developerProfileRepository,
          agencyRepository,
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

        if (body.agency?.id)
          await this.saveAgency(
            entity,
            developerRepository,
            agencyRepository,
            body.agency.id,
          );
        else if (entity.agency?.id)
          await developerRepository.update(
            { id: entity.id },
            {
              agency: null,
            },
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
          draft: body.profile.draft,
          developer: entity,
        });
      },
    );
  }

  async saveAgency(
    entity: DeveloperEntity,
    developerRepository: DeveloperRepository,
    agencyRepository: AgencyRepository,
    agencyId: AgencyEntity['id'],
  ): Promise<void> {
    const selectedAgency = await agencyRepository.findOne({
      where: { id: agencyId },
    });

    if (!selectedAgency) throw new UnauthorizedException('Agency not found');

    await developerRepository.update(
      { id: entity.id },
      {
        agency: selectedAgency,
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

  async close(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<void> {
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, sessionRepository } =
          this.transactionalRepositories(entityManager);
        await userRepository.save({
          id: session.user.id,
          active: false,
        });
        await sessionRepository.delete({ id: session.id });
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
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
      agencyRepository: this.agencyRepository.transactional(entityManager),
    };
  }
}
