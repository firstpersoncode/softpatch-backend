import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  CertificationDto,
  DeveloperDto,
  EducationDto,
  ExperienceDto,
  ProjectDto,
} from './developer.dtos';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { DeveloperProfileRepository } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationRepository } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationRepository } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceRepository } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectRepository } from 'src/entities/developer/developer_project.entity';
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
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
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

        // if (body.agency?.id)
        //   await this.saveAgency(
        //     entity,
        //     developerRepository,
        //     agencyRepository,
        //     body.agency.id,
        //   );
        // else if (entity.agency?.id)
        //   await developerRepository.update(
        //     { id: entity.id },
        //     {
        //       agency: null,
        //     },
        //   );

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
        //     user: session.user,
        //   } as DeveloperEntity);
        // else {
        //   const zoho_ref = await this.zohoMiddlewareService.createContact({
        //     ...entity,
        //     ...body,
        //     user: session.user,
        //   } as DeveloperEntity);

        //   await developerRepository.update(
        //     { id: entity.id },
        //     {
        //       zoho_ref,
        //     },
        //   );
        // }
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

  calculateProfileCompletion(developer: DeveloperEntity): {
    total: number;
    missing: { field: string; value: number }[];
  } {
    const entity = developer;
    const profile = entity.profile;
    let total = 0;

    const totalBasicFields = 35;

    const _basicFields = [
      'name',
      'dob',
      'country',
      'nationality',
      'years_of_experience',
      'job_title',
      'about',
    ];

    const basicFields = _basicFields.map((field) => {
      return {
        field,
        value: Math.ceil(totalBasicFields / _basicFields.length),
      };
    });

    let missingFields = [
      ...basicFields,
      {
        field: 'educations',
        value: 10,
      },
      {
        field: 'certifications',
        value: 10,
      },
      {
        field: 'experiences',
        value: 7.5,
      },
      {
        field: 'experiences.frameworks',
        value: 7.5,
      },
      {
        field: 'projects',
        value: 7.5,
      },
      {
        field: 'projects.frameworks',
        value: 7.5,
      },
      {
        field: 'skills',
        value: 15,
      },
    ];

    if (!profile) {
      return {
        total: 0,
        missing: missingFields,
      };
    }

    basicFields.forEach((field) => {
      if (!!profile?.[field.field]) {
        total += field.value;
        missingFields = missingFields.filter((f) => f.field !== field.field);
      }
    });

    if (entity?.educations?.length > 0) {
      const field = missingFields.find((f) => f.field === 'educations');
      total += field.value;
      missingFields = missingFields.filter((f) => f.field !== field.field);
    }

    if (entity?.certifications?.length > 0) {
      const field = missingFields.find((f) => f.field === 'certifications');
      total += field.value;
      missingFields = missingFields.filter((f) => f.field !== field.field);
    }

    if (entity?.experiences?.length > 0) {
      const field = missingFields.find((f) => f.field === 'experiences');
      total += field.value;
      missingFields = missingFields.filter((f) => f.field !== field.field);
      const frameworks = entity.experiences.reduce((acc, experience) => {
        if (experience.frameworks) {
          experience.frameworks.forEach((framework) => {
            if (!acc.includes(framework.id)) {
              acc.push(framework.id);
            }
          });
        }
        return acc;
      }, []);
      if (frameworks.length > 0) {
        const field = missingFields.find(
          (f) => f.field === 'experiences.frameworks',
        );
        total += field.value;
        missingFields = missingFields.filter((f) => f.field !== field.field);
      }
    }

    if (entity?.projects?.length > 0) {
      const field = missingFields.find((f) => f.field === 'projects');
      total += field.value;
      missingFields = missingFields.filter((f) => f.field !== field.field);
      const frameworks = entity.projects.reduce((acc, project) => {
        if (project.frameworks) {
          project.frameworks.forEach((framework) => {
            if (!acc.includes(framework.id)) {
              acc.push(framework.id);
            }
          });
        }
        return acc;
      }, []);
      if (frameworks.length > 0) {
        const field = missingFields.find(
          (f) => f.field === 'projects.frameworks',
        );
        total += field.value;
        missingFields = missingFields.filter((f) => f.field !== field.field);
      }
    }

    if (entity?.skills?.length > 0) {
      const field = missingFields.find((f) => f.field === 'skills');
      total += field.value;
      missingFields = missingFields.filter((f) => f.field !== field.field);
    }

    return {
      total,
      missing: missingFields,
    };
  }

  getCompletion(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): {
    total: number;
    missing: { field: string; value: number }[];
  } {
    const entity = session.user.entity;
    return this.calculateProfileCompletion(entity);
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
