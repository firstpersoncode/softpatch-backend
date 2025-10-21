import { Injectable } from '@nestjs/common';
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
import { Repository } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';
import {
  DeveloperSettingEntity,
  DeveloperSettingRepository,
} from 'src/entities/developer/developer_setting.entity';
@Injectable()
export class DeveloperProfileService {
  constructor(
    private readonly developerSettingRepository: DeveloperSettingRepository,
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

  async getSetting(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<DeveloperSettingEntity> {
    const entity = session.user.entity;
    const setting = entity.setting;

    if (!setting) {
      return null;
    }

    return setting;
  }

  async saveSetting(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    body: {
      status: string;
      locations: string[];
      work_setups: string[];
      job_arrangements: string[];
      timezones: string[];
    },
  ): Promise<void> {
    const entity = session.user.entity;
    const setting = entity.setting;

    if (!setting) {
      await this.developerSettingRepository.save({
        ...body,
        developer: entity,
      });
    } else {
      await this.developerSettingRepository.update({ id: setting.id }, body);
    }
  }

  async close(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<void> {
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const userRepository = entityManager.getRepository(UserEntity);
        const sessionRepository = entityManager.getRepository(SessionEntity);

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
}
