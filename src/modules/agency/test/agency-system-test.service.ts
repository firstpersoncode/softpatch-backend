import { Injectable } from '@nestjs/common';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import {
  SkillTestWithQuestionsCount,
  TestsFiltersDto,
} from 'src/modules/developer/developer.dtos';
import { DeveloperTestService } from 'src/modules/developer/test/developer-test.service';
import { In } from 'typeorm';

@Injectable()
export class AgencySystemTestService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly developerTestService: DeveloperTestService,
    private readonly skillTestRepository: SkillTestRepository,
  ) {}

  async getTests(
    developerId: DeveloperEntity['id'],
    filters: TestsFiltersDto,
  ): Promise<SkillTestWithQuestionsCount[]> {
    const developer = await this.developerRepository.findOne({
      where: { id: developerId },
      relations: {
        skills: { framework: true, history: { skillTest: true, tags: true } },
        experiences: { frameworks: true },
        projects: { frameworks: true },
        employments: { job: { frameworks: true } },
      },
    });
    if (!developer) {
      throw new Error('Developer not found');
    }
    return this.developerTestService.queryTests(developer, filters);
  }

  async countTests(
    developerId: DeveloperEntity['id'],
    filters: TestsFiltersDto,
  ): Promise<number> {
    const developer = await this.developerRepository.findOne({
      where: { id: developerId },
      relations: {
        skills: { framework: true, history: { skillTest: true, tags: true } },
        experiences: { frameworks: true },
        projects: { frameworks: true },
        employments: { job: { frameworks: true } },
      },
    });
    if (!developer) {
      throw new Error('Developer not found');
    }
    return this.developerTestService.queryCountTests(developer, filters);
  }

  async getTestsByIds(
    ids: SkillTestEntity['id'][],
  ): Promise<SkillTestEntity[]> {
    return this.skillTestRepository.find({
      where: { id: In(ids) },
    });
  }

  async getTestById(
    id: SkillTestEntity['id'],
  ): Promise<SkillTestWithQuestionsCount> {
    const skillTest = await this.skillTestRepository.findOne({
      where: { id },
      relations: {
        tasks: { files: true, questions: true },
        frameworks: true,
        tags: true,
      },
    });

    let result: SkillTestWithQuestionsCount | null = null;

    if (skillTest) {
      result = {
        ...skillTest,
        tasks: skillTest.tasks.map((task) => ({
          ...task,
          questions: undefined,
          questions_count: task.questions.length,
        })),
      };
    }

    return result as SkillTestWithQuestionsCount;
  }
}
