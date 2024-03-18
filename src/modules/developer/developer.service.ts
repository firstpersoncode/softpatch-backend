import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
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
import { Request, Response } from 'express';
import { TokenSession, createToken, decodeToken } from 'src/utils/jwt';
import { UserDto } from 'src/dtos/auth.dtos';
import { validateEmail, validatePassword } from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { DeveloperProjectEntity } from 'src/entities/developer_project.entity';
import { DeveloperProfileEntity } from 'src/entities/developer_profile.entity';
import { DeveloperEducationEntity } from 'src/entities/developer_education.entity';
import { DeveloperCertificationEntity } from 'src/entities/developer_certification.entity';
import { DeveloperExperienceEntity } from 'src/entities/developer_experience.entity';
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
  ) {}

  async signUp(
    body: UserDto,
    res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    if (
      !body.username ||
      body.username.length < 6 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.developerRepository.findOne({
      where: { username: body.username, active: true },
    });

    if (currUser) throw new ForbiddenException('User already exists.');

    try {
      const newUser = await this.createUser(body);

      const token = createToken({
        payload: {
          id: newUser.id,
          role: 'developer',
          type: 'signup',
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return { ...newUser, profile: null, type: 'signup' };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async signIn(
    body: UserDto,
    res: Response,
  ): Promise<DeveloperEntity & { type: string }> {
    if (!body.username || !validateEmail(body.username))
      throw new ForbiddenException('Invalid email.');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.developerRepository.findOne({
      where: { username: body.username, active: true },
      select: {
        id: true,
        username: true,
        password: true,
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

    if (!currUser) throw new NotFoundException('User not found.');

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword) throw new ForbiddenException('Invalid password.');

    const token = createToken({
      payload: {
        id: currUser.id,
        role: 'developer',
        type: 'signin',
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    delete currUser.password;

    return { ...currUser, type: 'signin' };
  }

  async getUser(req: Request): Promise<DeveloperEntity & { type: string }> {
    const token = req.cookies.session;
    const decodedToken = decodeToken<TokenSession>(token);

    const user = await this.developerRepository.findOne({
      where: { id: decodedToken.payload.id, active: true },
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

    return { ...user, type: decodedToken.payload.type };
  }

  async createUser(user: UserDto): Promise<DeveloperEntity> {
    const encryptedPassword = await encodePassword(user.password);

    return this.developerRepository.save({
      username: user.username,
      password: encryptedPassword,
      active: true,
    });
  }

  async close(req: Request, res: Response): Promise<void> {
    const token = req.cookies.session;
    const decodedToken = decodeToken<TokenSession>(token);
    res.clearCookie('session');
    await this.developerRepository.save({
      id: decodedToken.payload.id,
      active: false,
    });
  }

  async saveProfile(
    req: Request,
    res: Response,
    developer: DeveloperDto,
  ): Promise<DeveloperEntity & { type: string }> {
    try {
      const { type, ...user } = await this.getUser(req);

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

      const token = createToken({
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
