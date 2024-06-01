import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CertificationDto,
  DeveloperDto,
  EducationDto,
  ExperienceDto,
  ProjectDto,
} from './developer.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';

@Injectable()
export class DeveloperProfileService {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(DeveloperProfileEntity)
    private readonly developerProfileRepository: Repository<DeveloperProfileEntity>,
    @InjectRepository(DeveloperEducationEntity)
    private readonly developerEducationRepository: Repository<DeveloperEducationEntity>,
    @InjectRepository(DeveloperCertificationEntity)
    private readonly developerCertificationRepository: Repository<DeveloperCertificationEntity>,
    @InjectRepository(DeveloperExperienceEntity)
    private readonly developerExperienceRepository: Repository<DeveloperExperienceEntity>,
    @InjectRepository(DeveloperProjectEntity)
    private readonly developerProjectRepository: Repository<DeveloperProjectEntity>,
  ) {}

  async saveProfile(
    session: SessionEntity & {
      user: UserEntity & {
        entity: DeveloperEntity;
      };
    },
    body: DeveloperDto,
  ): Promise<void> {
    try {
      const entity = session.user.entity;

      if (body.educations?.length)
        await this.saveEducations(entity, body.educations);

      if (body.certifications?.length)
        await this.saveCertifications(entity, body.certifications);

      if (body.experiences?.length)
        await this.saveExperiences(entity, body.experiences);

      if (body.projects?.length) await this.saveProjects(entity, body.projects);

      await this.developerProfileRepository.save({
        ...body.profile,
        developer: entity,
      });
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async saveEducations(
    entity: DeveloperEntity,
    educations: EducationDto[],
  ): Promise<void> {
    for (const education of educations) {
      await this.developerEducationRepository.save({
        ...education,
        developer: entity,
      });
    }
  }

  async saveCertifications(
    entity: DeveloperEntity,
    certifications: CertificationDto[],
  ): Promise<void> {
    for (const certification of certifications) {
      await this.developerCertificationRepository.save({
        ...certification,
        developer: entity,
      });
    }
  }

  async saveExperiences(
    entity: DeveloperEntity,
    experiences: ExperienceDto[],
  ): Promise<void> {
    for (const experience of experiences) {
      await this.developerExperienceRepository.save({
        ...experience,
        developer: entity,
      });
    }
  }

  async saveProjects(
    entity: DeveloperEntity,
    projects: ProjectDto[],
  ): Promise<void> {
    for (const project of projects) {
      const frameworks = project.frameworks.filter((f) => f.id);
      const customFrameworks = project.frameworks.filter((f) => !f.id);

      await this.developerProjectRepository.save({
        ...project,
        frameworks,
        custom_frameworks: customFrameworks,
        developer: entity,
      });
    }
  }

  async close(
    session: SessionEntity & {
      user: UserEntity & {
        entity: DeveloperEntity;
      };
    },
  ): Promise<void> {
    await this.userRepository.save({
      id: session.user.id,
      active: false,
    });
    await this.sessionRepository.delete({ id: session.id });
  }
}
