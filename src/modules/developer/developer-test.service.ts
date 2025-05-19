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
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    filters: TestsFiltersDto,
  ): Promise<SkillTestEntity[]> {
    const query = this.skillTestRepository
      .createQueryBuilder('skill_test')
      .leftJoinAndSelect('skill_test.tasks', 'tasks')
      .leftJoinAndSelect('skill_test.frameworks', 'frameworks')
      .where('skill_test.published = :published', { published: true });

    if (filters.search) {
      query.andWhere('skill_test.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    if (filters.suggestedSkills) {
      const filterSkillIds = filters.suggestedSkills
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));

      if (filterSkillIds.length > 0) {
        query.innerJoin(
          'skill_test.frameworks',
          'filter_frameworks',
          'filter_frameworks.id IN (:...filterSkillIds)',
          { filterSkillIds },
        );
      }
    }

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;
    query.skip(skip).take(limit);

    const suggested = this.getPrioritizedFrameworks(session.user.entity);
    const suggestedSkillIds = suggested.map((skill) => skill.id);

    if (suggestedSkillIds.length > 0) {
      query
        .addSelect(
          `CASE WHEN frameworks.id IN (:...suggestedIds) THEN 1 ELSE 2 END`,
          'framework_priority',
        )
        .setParameter('suggestedIds', suggestedSkillIds)
        .orderBy('framework_priority', 'ASC')
        .addOrderBy('skill_test.created_at', 'DESC');
    } else {
      query.orderBy('skill_test.created_at', 'DESC');
    }

    return query.getMany();
  }

  async countTests(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    filters: TestsFiltersDto,
  ): Promise<number> {
    // Create a query builder for proper counting with many-to-many relationships
    const query = this.skillTestRepository
      .createQueryBuilder('skill_test')
      .where('skill_test.published = :published', { published: true });

    // Handle search filter
    if (filters.search) {
      query.andWhere('skill_test.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    // Handle suggested skills filter
    if (filters.suggestedSkills) {
      const filterSkillIds = filters.suggestedSkills
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));

      if (filterSkillIds.length > 0) {
        // Join the junction table to filter by specific frameworks
        query.innerJoin(
          'skill_test.frameworks',
          'filter_frameworks',
          'filter_frameworks.id IN (:...filterSkillIds)',
          { filterSkillIds },
        );
      }
    }

    return query.getCount();
  }

  async getTest(id: SkillTestEntity['id']): Promise<SkillTestEntity> {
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
    const skills = this.getPrioritizedFrameworks(entity);

    return skills.slice(0, 5);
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

    // const totalPoints = skillTest.tasks.reduce(
    //   (acc, task) => acc + (task.points ?? 0),
    //   0,
    // );
    // const taskWithoutPoints = skillTest.tasks.filter((task) => !task.points);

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

      // const taskWeight = task.points ?? (100 - totalPoints) / taskWithoutPoints.length;

      const taskScorePercentage =
        (correctAnswers.length / task.questions.length) * 100;

      task.score = Math.floor(taskScorePercentage);

      return task;
    });

    const totalTasksScore = tasks.reduce(
      (acc, task) => acc + (task.score ?? 0),
      0,
    );
    const score = Math.floor(totalTasksScore / tasks.length);

    const frameworks = skillTest.frameworks;
    const history = {
      score,
      status: score >= (skillTest.min_score ?? 50) ? 'pass' : 'fail',
      title: skillTest.title,
      level: skillTest.level,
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

  private getPrioritizedFrameworks(developer: DeveloperEntity) {
    const currentSkills =
      developer.skills?.map((skill) => skill.framework) || [];
    const experiencedSkills =
      developer.experiences?.map((project) => project.frameworks).flat() || [];
    const projectSkills =
      developer.projects?.map((project) => project.frameworks).flat() || [];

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
