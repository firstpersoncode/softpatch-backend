import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import {
  AgencyTestEntity,
  AgencyTestRepository,
} from 'src/entities/agency/agency_test.entity';

@Injectable()
export class DeveloperHiringService {
  constructor(
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly agencyTestRepository: AgencyTestRepository,
  ) {}

  async fetchCandidate(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateEntity> {
    return this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        pipeline: {
          agency: {
            user: true,
          },
        },
      },
    });
  }

  async fetchJobs(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<ClientJobEntity[]> {
    // Get developer from session with all framework relations
    const developer = await this.developerRepository.findOne({
      where: { id: session.user.entity.id },
      relations: {
        skills: {
          framework: true,
          history: {
            tags: true,
            skillTest: {
              frameworks: true,
            },
          },
        },
        experiences: {
          frameworks: true,
        },
        projects: {
          frameworks: true,
        },
      },
    });

    if (!developer) throw new BadRequestException('Developer is required');

    // Query all jobs directly from database
    const allJobs = await this.clientJobRepository.find({
      relations: {
        frameworks: true,
        optional_frameworks: true,
        client: {
          profile: true,
        },
      },
    });

    if (!allJobs.length) {
      return [];
    }

    // Get prioritized frameworks from developer profile
    const prioritizedFrameworks = this.getPrioritizedFrameworks(developer);

    // Count framework occurrences for frequency-based scoring
    const frameworkCounts = new Map<number, number>();
    prioritizedFrameworks.forEach((framework) => {
      const count = frameworkCounts.get(framework.id) || 0;
      frameworkCounts.set(framework.id, count + 1);
    });

    const uniqueFrameworkIds = Array.from(frameworkCounts.keys());

    if (uniqueFrameworkIds.length === 0) {
      // If developer has no frameworks, return all jobs
      return allJobs;
    }

    // Filter and score jobs based on framework matching
    const scoredJobs = allJobs
      .map((job) => {
        let score = 0;

        // Score based on required frameworks
        job.frameworks?.forEach((framework) => {
          const count = frameworkCounts.get(framework.id) || 0;
          score += count * 2; // Weight required frameworks higher
        });

        // Score based on optional frameworks
        job.optional_frameworks?.forEach((framework) => {
          const count = frameworkCounts.get(framework.id) || 0;
          score += count; // Lower weight for optional frameworks
        });

        return { job, score };
      })
      .filter(({ score }) => score > 0) // Only return jobs with matching frameworks
      .sort((a, b) => b.score - a.score) // Sort by score descending
      .map(({ job }) => job);

    return scoredJobs;
  }

  async fetchJob(jobId: ClientJobEntity['id']): Promise<ClientJobEntity> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
      relations: {
        client: {
          profile: true,
        },
        frameworks: true,
        optional_frameworks: true,
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    return job;
  }

  async fetchTest(
    testId: AgencyTestEntity['id'],
    // candidateId: PipelineCandidateEntity['id'],
  ): Promise<AgencyTestEntity> {
    const test = await this.agencyTestRepository.findOne({
      where: { id: testId },
      relations: {
        agency: {
          profile: true,
        },
        files: true,
      },
    });

    if (!test) throw new BadRequestException('Test is not found');

    return test;
  }

  async fetchMsisdn(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    jobId: ClientJobEntity['id'],
  ): Promise<string> {
    const developer = await this.developerRepository.findOne({
      where: { id: session.user.entity.id },
      relations: {
        profile: true,
      },
    });

    if (!developer) throw new BadRequestException('Developer is required');

    const profile = developer.profile;

    if (!profile)
      throw new BadRequestException('Developer profile is required');

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { job: { id: jobId } },
    });

    return profile.phonenumber ?? candidate?.phonenumber;
  }

  private getPrioritizedFrameworks(
    developer: DeveloperEntity,
  ): FrameworkEntity[] {
    const currentSkills =
      developer.skills
        ?.filter((skill) => !!skill.framework)
        ?.map((skill) => skill.framework) || [];

    const currentTags =
      developer.skills
        ?.filter((skill) => !!skill.history?.length)
        ?.map((skill) => skill.history.map((history) => history.tags).flat())
        .flat() || [];

    const historySkills =
      developer.skills
        ?.filter((skill) => !!skill.history?.length)
        ?.map((skill) =>
          skill.history
            .filter((history) => !!history.skillTest?.frameworks?.length)
            .map((history) => history.skillTest.frameworks)
            .flat(),
        )
        .flat() || [];

    const experiencedSkills =
      developer.experiences
        ?.filter((experience) => !!experience.frameworks?.length)
        ?.map((experience) => experience.frameworks)
        .flat() || [];

    const projectSkills =
      developer.projects
        ?.filter((project) => !!project.frameworks?.length)
        ?.map((project) => project.frameworks)
        .flat() || [];

    const allSkills = [
      ...currentSkills,
      ...historySkills,
      ...currentTags,
      ...experiencedSkills,
      ...projectSkills,
    ];

    // Count occurrences of each framework
    const frameworkCounts = new Map<
      number,
      { framework: FrameworkEntity; count: number }
    >();

    allSkills.forEach((framework) => {
      const existing = frameworkCounts.get(framework.id);
      if (existing) {
        existing.count += 1;
      } else {
        frameworkCounts.set(framework.id, { framework, count: 1 });
      }
    });

    // Sort by count (descending) and return the frameworks in sorted order
    const sortedFrameworkEntries = Array.from(frameworkCounts.values()).sort(
      (a, b) => b.count - a.count,
    );

    // Return frameworks in order, with duplicates based on their count
    const result: FrameworkEntity[] = [];
    sortedFrameworkEntries.forEach(({ framework, count }) => {
      for (let i = 0; i < count; i++) {
        result.push(framework);
      }
    });

    return result;
  }
}
