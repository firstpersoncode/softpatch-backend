import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AgencyDto,
  DeveloperDto,
  JobDto,
  TestDto,
  TrainingDto,
} from './agency.dtos';
import { Request, Response } from 'express';
import { TokenSession, createToken, decodeToken } from 'src/utils/jwt';
import { UserDto } from 'src/dtos/auth.dtos';
import { validateEmail, validatePassword } from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { AgencyEntity } from 'src/entities/agency.entity';
import { AgencyDeveloperEntity } from 'src/entities/agency_developer.entity';
import { AgencyJobEntity } from 'src/entities/agency_job.entity';
import { AgencyTestEntity } from 'src/entities/agency_test.entity';
import { AgencyTrainingEntity } from 'src/entities/agency_training.entity';
import { AgencyProfileEntity } from 'src/entities/agency_profile.entity';

@Injectable()
export class AgencyService {
  constructor(
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    @InjectRepository(AgencyProfileEntity)
    private readonly agencyProfileRepository: Repository<AgencyProfileEntity>,
    @InjectRepository(AgencyDeveloperEntity)
    private readonly agencyDeveloperRepository: Repository<AgencyDeveloperEntity>,
    @InjectRepository(AgencyJobEntity)
    private readonly agencyJobRepository: Repository<AgencyJobEntity>,
    @InjectRepository(AgencyTestEntity)
    private readonly agencyTestRepository: Repository<AgencyTestEntity>,
    @InjectRepository(AgencyTrainingEntity)
    private readonly agencyTrainingRepository: Repository<AgencyTrainingEntity>,
  ) {}

  async signUp(
    body: UserDto,
    res: Response,
  ): Promise<AgencyEntity & { type: string }> {
    if (
      !body.username ||
      body.username.length < 6 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.agencyRepository.findOne({
      where: { username: body.username },
    });

    if (currUser) throw new ForbiddenException('User already exists.');

    try {
      const newUser = await this.createUser(body);

      const token = createToken({
        payload: {
          id: newUser.id,
          role: 'agency',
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
  ): Promise<AgencyEntity & { type: string }> {
    if (!body.username || !validateEmail(body.username))
      throw new ForbiddenException('Invalid email.');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.agencyRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
        password: true,
      },
      relations: {
        profile: true,
        developers: {
          frameworks: true,
        },
        jobs: true,
        tests: true,
        trainings: true,
      },
      order: {
        developers: {
          id: 'ASC',
        },
        jobs: {
          id: 'ASC',
        },
        tests: {
          id: 'ASC',
        },
        trainings: {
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
        role: 'agency',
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

  async getUser(req: Request): Promise<AgencyEntity & { type: string }> {
    const token = req.cookies.session;
    const decodedToken = decodeToken<TokenSession>(token);

    const user = await this.agencyRepository.findOne({
      where: { id: decodedToken.payload.id },
      select: {
        id: true,
        username: true,
      },
      relations: {
        profile: true,
        developers: {
          frameworks: true,
        },
        jobs: true,
        tests: true,
        trainings: true,
      },
      order: {
        developers: {
          id: 'ASC',
        },
        jobs: {
          id: 'ASC',
        },
        tests: {
          id: 'ASC',
        },
        trainings: {
          id: 'ASC',
        },
      },
    });

    return { ...user, type: decodedToken.payload.type };
  }

  async createUser(user: UserDto): Promise<AgencyEntity> {
    const encryptedPassword = await encodePassword(user.password);

    return this.agencyRepository.save({
      username: user.username,
      password: encryptedPassword,
    });
  }

  async saveProfile(
    req: Request,
    res: Response,
    agency: AgencyDto,
  ): Promise<AgencyEntity & { type: string }> {
    const { type, ...user } = await this.getUser(req);

    try {
      const savedProfile = await this.agencyProfileRepository.save({
        ...agency.profile,
        agency: user,
      });

      const token = createToken({
        payload: {
          id: user.id,
          role: 'agency',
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
        type: type !== 'signin' ? 'signin' : type,
      };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async saveDeveloper(
    req: Request,
    developer: DeveloperDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.getUser(req);
      let savedDevelopers = user.developers;

      const savedDeveloper = await this.agencyDeveloperRepository.save({
        ...developer,
        agency: user,
      });

      if (!developer.id) savedDevelopers.push(savedDeveloper);
      else
        savedDevelopers = savedDevelopers.map((d) => {
          const selectedDeveloper = d.id === savedDeveloper.id;
          if (selectedDeveloper) return { ...d, ...savedDeveloper };
          return d;
        });

      return { ...user, developers: savedDevelopers, type };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async saveJob(
    req: Request,
    job: JobDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.getUser(req);
      let savedJobs = user.jobs;

      const savedAgencyJob = await this.agencyJobRepository.save({
        ...job,
        agency: user,
      });

      if (!job.id) savedJobs.push(savedAgencyJob);
      else
        savedJobs = savedJobs.map((d) => {
          const selectedJob = d.id === savedAgencyJob.id;
          if (selectedJob) return { ...d, ...savedAgencyJob };
          return d;
        });

      return { ...user, jobs: savedJobs, type };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async saveTest(
    req: Request,
    test: TestDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.getUser(req);
      let savedTests = user.tests;

      const savedTest = await this.agencyTestRepository.save({
        ...test,
        agency: user,
      });

      if (!test.id) savedTests.push(savedTest);
      else
        savedTests = savedTests.map((d) => {
          const selectedTest = d.id === savedTest.id;
          if (selectedTest) return { ...d, ...savedTest };
          return d;
        });

      return { ...user, tests: savedTests, type };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async saveTraining(
    req: Request,
    training: TrainingDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.getUser(req);
      let savedTrainings = user.trainings;

      const savedTraining = await this.agencyTrainingRepository.save({
        ...training,
        agency: user,
      });

      if (!training.id) savedTrainings.push(savedTraining);
      else
        savedTrainings = savedTrainings.map((d) => {
          const selectedTraining = d.id === savedTraining.id;
          if (selectedTraining) return { ...d, ...savedTraining };
          return d;
        });

      return { ...user, trainings: savedTrainings, type };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
