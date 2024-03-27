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
import { DeveloperEntity } from 'src/entities/developer.entity';
import { Response } from 'express';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { DeveloperProjectEntity } from 'src/entities/developer_project.entity';
import { DeveloperProfileEntity } from 'src/entities/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer_experience.entity';
import { SessionDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class DeveloperService {
  constructor(
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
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
    @InjectRepository(FrameworkEntity)
    private readonly frameworkRepository: Repository<FrameworkEntity>,
    private readonly jwtService: JWTService,
  ) {}

  async getUser(
    session: SessionDto,
  ): Promise<DeveloperEntity & { type: string }> {
    const user = await this.developerRepository.findOne({
      where: { id: session.id, active: true },
      select: {
        id: true,
        username: true,
      },
      relations: {
        profile: true,
        educations: true,
        certifications: true,
        experiences: true,
        projects: {
          frameworks: true,
        },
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
    });

    return { ...user, type: session.type };
  }

  async close(session: SessionDto): Promise<void> {
    await this.developerRepository.save({
      id: session.id,
      active: false,
    });
  }

  async saveProfile(
    session: SessionDto,
    res: Response,
    developer: DeveloperDto,
  ): Promise<DeveloperEntity & { type: string }> {
    try {
      const { type, ...user } = await this.getUser(session);

      let savedEducations = user.educations;
      if (developer.educations?.length) {
        savedEducations = await this.saveEducations(user, developer.educations);
      }

      let savedCertifications = user.certifications;
      if (developer.certifications?.length) {
        savedCertifications = await this.saveCertifications(
          user,
          developer.certifications,
        );
      }

      let savedExperiences = user.experiences;
      if (developer.experiences?.length) {
        savedExperiences = await this.saveExperiences(
          user,
          developer.experiences,
        );
      }

      let savedProjects = user.projects;
      if (developer.projects?.length) {
        savedProjects = await this.saveProjects(user, developer.projects);
      }

      const savedProfile = await this.developerProfileRepository.save({
        ...developer.profile,
        developer: user,
      });

      const token = this.jwtService.createToken({
        payload: {
          id: user.id,
          role: 'developer',
          type: type !== 'signin' ? 'signin' : type,
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return {
        ...user,
        profile: savedProfile,
        educations: savedEducations,
        certifications: savedCertifications,
        experiences: savedExperiences,
        projects: savedProjects,
        type: type !== 'signin' ? 'signin' : type,
      };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async saveEducations(
    user: DeveloperEntity,
    educations: EducationDto[],
  ): Promise<DeveloperEducationEntity[]> {
    const savedEducations: DeveloperEducationEntity[] = [];

    for (const education of educations) {
      const savedEducation = await this.developerEducationRepository.save({
        ...education,
        developer: user,
      });

      savedEducations.push(savedEducation);
    }

    return savedEducations;
  }

  async saveCertifications(
    user: DeveloperEntity,
    certifications: CertificationDto[],
  ): Promise<DeveloperCertificationEntity[]> {
    const savedCertifications: DeveloperCertificationEntity[] = [];

    for (const certification of certifications) {
      const savedCertification =
        await this.developerCertificationRepository.save({
          ...certification,
          developer: user,
        });

      savedCertifications.push(savedCertification);
    }

    return savedCertifications;
  }

  async saveExperiences(
    user: DeveloperEntity,
    experiences: ExperienceDto[],
  ): Promise<DeveloperExperienceEntity[]> {
    const savedExperiences: DeveloperExperienceEntity[] = [];

    for (const experience of experiences) {
      const savedExperience = await this.developerExperienceRepository.save({
        ...experience,
        developer: user,
      });

      savedExperiences.push(savedExperience);
    }

    return savedExperiences;
  }

  async saveProjects(
    user: DeveloperEntity,
    projects: ProjectDto[],
  ): Promise<DeveloperProjectEntity[]> {
    const savedProjects: DeveloperProjectEntity[] = [];
    let newlySavedFrameworks: FrameworkEntity[] = [];

    for (const project of projects) {
      project.frameworks = project.frameworks.map((f) => {
        const newlySavedFramework = newlySavedFrameworks.find(
          (obj) => obj.name === f.name,
        );
        if (newlySavedFramework) return { ...f, ...newlySavedFramework };
        return f;
      });

      const newFrameworks = project.frameworks.filter((f) => !f.id);

      if (newFrameworks.length) {
        const savedFramewoks =
          await this.frameworkRepository.save(newFrameworks);

        project.frameworks = project.frameworks.map((f) => {
          const newlySavedFramework = savedFramewoks.find(
            (obj) => obj.name === f.name,
          );
          if (newlySavedFramework) return { ...f, ...newlySavedFramework };
          return f;
        });
        newlySavedFrameworks = [...newlySavedFrameworks, ...savedFramewoks];
      }

      const savedProject = await this.developerProjectRepository.save({
        ...project,
        developer: user,
      });

      savedProjects.push(savedProject);
    }

    return savedProjects;
  }
}
