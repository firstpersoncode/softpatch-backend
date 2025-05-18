import { Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityManager, ILike, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { TaskDto, TestsFiltersDto } from './developer.dtos';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { DeveloperSkillRepository } from 'src/entities/developer/developer_skill.entity';
import { DeveloperSkillHistoryRepository } from 'src/entities/developer/developer_skill-history.entity';

// import NodeSchedule from 'node-schedule';
@Injectable()
export class DeveloperTestService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly skillTestRepository: SkillTestRepository,
    private readonly developerSkillRepository: DeveloperSkillRepository,
    private readonly developerSkillHistoryRepository: DeveloperSkillHistoryRepository,
    private readonly frameworkRepository: FrameworkRepository,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async getTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    filters: TestsFiltersDto,
  ): Promise<SkillTestEntity[]> {
    const filterSort = filters.sort || 'ASC';
    const sorter = {
      direction: filterSort,
      nulls: 'LAST',
    };

    let order: any = {
      created_at: sorter,
    };

    if (filters.sortBy) {
      const sortBys = filters.sortBy.split('.');
      if (sortBys.length > 1) {
        order = sortBys.reduceRight((acc: any, cur: string) => {
          return { [cur]: acc };
        }, sorter);
      } else {
        order = {
          [filters.sortBy]: sorter,
        };
      }
    }

    let where: any = {};
    const wheres = [];

    if (filters.suggestedSkills) {
      const suggestedSkills = filters.suggestedSkills
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, frameworks: { id: In(suggestedSkills) } };
    }

    if (filters.search) {
      where = {
        ...where,
        title: ILike(`%${filters.search}%`),
      };
    }

    if (!wheres.length) wheres.push(where);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    return this.skillTestRepository.find({
      where: wheres,
      relations: { tasks: true, frameworks: true },
      order,
      skip,
      take: limit,
    });
  }

  async countTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    filters: TestsFiltersDto,
  ): Promise<number> {
    let where: any = {};
    const wheres = [];

    if (filters.suggestedSkills) {
      const suggestedSkills = filters.suggestedSkills
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, frameworks: { id: In(suggestedSkills) } };
    }

    if (filters.search) {
      where = {
        ...where,
        title: ILike(`%${filters.search}%`),
      };
    }

    if (!wheres.length) wheres.push(where);

    return this.skillTestRepository.count({
      where: wheres,
    });
  }

  async getTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    id: SkillTestEntity['id'],
  ): Promise<SkillTestEntity> {
    const skillTest = await this.skillTestRepository.findOne({
      where: { id },
      relations: {
        tasks: { files: true, questions: true },
        frameworks: true,
      },
    });

    return skillTest;
  }

  async getSuggestedSkills(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<FrameworkEntity[]> {
    const entity = session.user.entity;
    const currentSkills = entity.skills?.map((skill) => skill.framework) || [];
    const experiencedSkills =
      entity.experiences?.map((project) => project.frameworks).flat() || [];
    const projectSkills =
      entity.projects?.map((project) => project.frameworks).flat() || [];

    const skills = [];

    [...currentSkills, ...experiencedSkills, ...projectSkills].forEach(
      (skill) => {
        if (!skills.find((s) => s.id === skill.id)) {
          skills.push(skill);
        }
      },
    );

    return skills;
  }

  async submitTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
    tasks: TaskDto[],
  ): Promise<void> {
    const entity = session.user.entity;

    const skillTest = await this.skillTestRepository.findOne({
      where: { id: testId },
      relations: {
        tasks: { questions: true },
        frameworks: true,
      },
    });

    if (!skillTest) {
      throw new Error('Skill test not found');
    }

    const totalPoints = skillTest.tasks.reduce(
      (acc, task) => acc + (task.points ?? 0),
      0,
    );
    const taskWithoutPoints = skillTest.tasks.filter((task) => !task.points);

    tasks = tasks.map((task) => {
      const correctAnswers = [];
      const wrongAnswers = [];

      task.questions.forEach((question) => {
        if (question.type === 'options') {
          const selectedOption = question.options.find(
            (option) => option.selected,
          );
          if (!!selectedOption?.value) correctAnswers.push(question);
          else wrongAnswers.push(question);
        } else if (question.type === 'cases') {
          const passed = question.options.some((option) => option.selected);
          if (!!passed) correctAnswers.push(question);
          else wrongAnswers.push(question);
        }
      });

      const taskWeight =
        task.points ?? (100 - totalPoints) / taskWithoutPoints.length;

      const totalQuestions = task.questions.length;
      const correctAnswersCount = correctAnswers.length;

      const correctAnswersPercentage =
        (correctAnswersCount / totalQuestions) * 100;

      const taskScorePercentage = (taskWeight * correctAnswersPercentage) / 100;
      task.score = Math.floor(taskScorePercentage);

      return task;
    });

    const score = tasks.reduce((acc, task) => acc + (task.score ?? 0), 0);

    const frameworks = skillTest.frameworks;
    const history = {
      score,
      status: score >= (skillTest.min_score ?? 50) ? 'pass' : 'fail',
      title: skillTest.title,
      tasks: skillTest.tasks.map((task) => {
        const selectedTask = tasks.find((t) => t.id === task.id);

        return {
          name: task.name,
          points: task.points,
          score: selectedTask ? selectedTask.score : 0,
          questions: selectedTask
            ? selectedTask.questions.map((question) => ({
                type: question.type,
                options: question.options.map((option) => ({
                  value: option.value,
                  selected: option.selected,
                })),
              }))
            : [],
        };
      }),
    };

    await this.entityTransactionService.transaction(
      async (entityManager: EntityManager) => {
        const { developerSkillRepository, developerSkillHistoryRepository } =
          this.transactionalRepositories(entityManager);

        for (const framework of frameworks) {
          const skill = await developerSkillRepository.findOne({
            where: {
              developer: { id: entity.id },
              framework: { id: framework.id },
            },
            relations: { history: true },
          });

          if (skill) {
            await developerSkillHistoryRepository.save({ ...history, skill });
            const historyScore = skill.history.reduce(
              (acc, curr) => acc + curr.score,
              0,
            );
            const averageScore = Math.floor(
              (historyScore + score) / (skill.history.length + 1),
            );
            console.log('averageScore', averageScore);
            await developerSkillRepository.update(
              {
                developer: { id: entity.id },
                framework: { id: framework.id },
              },
              {
                score: averageScore,
                updated_at: new Date(),
              },
            );
          } else {
            const newSkill = await developerSkillRepository.save({
              developer: entity,
              name: framework.name,
              framework,
              score,
            });

            await developerSkillHistoryRepository.save({
              ...history,
              skill: newSkill,
            });
          }
        }
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      skillTestRepository:
        this.skillTestRepository.transactional(entityManager),
      developerSkillRepository:
        this.developerSkillRepository.transactional(entityManager),
      developerSkillHistoryRepository:
        this.developerSkillHistoryRepository.transactional(entityManager),
    };
  }
}
