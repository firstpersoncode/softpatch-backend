import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeveloperDto, JobDto, TestDto, TrainingDto } from './agency.dtos';
import { AgencyEntity } from 'src/entities/agency.entity';
import { AgencyDeveloperEntity } from 'src/entities/agency_developer.entity';
import { AgencyJobEntity } from 'src/entities/agency_job.entity';
import { AgencyTestEntity } from 'src/entities/agency_test.entity';
import { AgencyTrainingEntity } from 'src/entities/agency_training.entity';
import { AgencyService } from './agency.service';
import { SessionDto } from 'src/dtos/auth.dtos';

@Injectable()
export class AgencyDetailsService {
  constructor(
    @InjectRepository(AgencyDeveloperEntity)
    private readonly agencyDeveloperRepository: Repository<AgencyDeveloperEntity>,
    @InjectRepository(AgencyJobEntity)
    private readonly agencyJobRepository: Repository<AgencyJobEntity>,
    @InjectRepository(AgencyTestEntity)
    private readonly agencyTestRepository: Repository<AgencyTestEntity>,
    @InjectRepository(AgencyTrainingEntity)
    private readonly agencyTrainingRepository: Repository<AgencyTrainingEntity>,
    private readonly agencyService: AgencyService,
  ) {}

  async saveDeveloper(
    session: SessionDto,
    developer: DeveloperDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.agencyService.getUser(session);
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
    session: SessionDto,
    job: JobDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.agencyService.getUser(session);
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
    session: SessionDto,
    test: TestDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.agencyService.getUser(session);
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
    session: SessionDto,
    training: TrainingDto,
  ): Promise<AgencyEntity & { type: string }> {
    try {
      const { type, ...user } = await this.agencyService.getUser(session);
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
