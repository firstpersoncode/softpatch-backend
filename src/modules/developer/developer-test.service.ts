import { Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityManager, In } from 'typeorm';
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
      .leftJoinAndSelect('tasks.questions', 'questions')
      .leftJoinAndSelect('skill_test.frameworks', 'frameworks')
      .leftJoinAndSelect('skill_test.tags', 'tags')
      .where('skill_test.published = :published', { published: true });

    if (filters.search) {
      query.andWhere('skill_test.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    if (filters.frameworks) {
      const filterSkillIds = filters.frameworks
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));

      if (filterSkillIds.length > 0) {
        // Use a subquery with OR condition to match either frameworks OR tags
        query.andWhere(
          `skill_test.id IN (
            SELECT st.id FROM skill_tests st
            LEFT JOIN skill_tests_frameworks_frameworks stf ON st.id = stf."skillTestsId"
            LEFT JOIN skill_tests_tags_frameworks stt ON st.id = stt."skillTestsId"
            WHERE stf."frameworksId" IN (:...filterSkillIds) OR stt."frameworksId" IN (:...filterSkillIds)
          )`,
          { filterSkillIds },
        );
      }
    }

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;
    query.skip(skip).take(limit);

    const suggested = await this.getPrioritizedFrameworks(session.user.entity);
    const suggestedSkillIds = suggested.map((skill) => skill.id);

    if (suggestedSkillIds.length > 0) {
      query
        .addSelect(
          `CASE WHEN frameworks.id IN (:...suggestedIds) OR tags.id IN (:...suggestedIds) THEN 1 ELSE 2 END`,
          'framework_priority',
        )
        .setParameter('suggestedIds', suggestedSkillIds)
        .orderBy('framework_priority', 'ASC')
        .addOrderBy('skill_test.created_at', 'DESC');
    } else {
      query.orderBy('skill_test.created_at', 'DESC');
    }

    const result = await query.getMany();

    if (result.length) {
      result.forEach((test) => {
        test.tasks.forEach((task) => {
          task.questions.forEach((question) => {
            question.options.forEach((option) => {
              option.value = undefined;
            });
          });
        });
      });
    }

    return result;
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
    if (filters.frameworks) {
      const filterSkillIds = filters.frameworks
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));

      if (filterSkillIds.length > 0) {
        // Use a subquery with OR condition to match either frameworks OR tags
        query.andWhere(
          `skill_test.id IN (
            SELECT st.id FROM skill_tests st
            LEFT JOIN skill_tests_frameworks_frameworks stf ON st.id = stf."skillTestsId"
            LEFT JOIN skill_tests_tags_frameworks stt ON st.id = stt."skillTestsId"
            WHERE stf."frameworksId" IN (:...filterSkillIds) OR stt."frameworksId" IN (:...filterSkillIds)
          )`,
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
        tags: true,
      },
    });

    if (skillTest) {
      skillTest.tasks.forEach((task) => {
        task.questions.forEach((question) => {
          question.options.forEach((option) => {
            option.value = undefined;
          });
        });
      });
    }

    return skillTest;
  }

  async getSuggestedSkills(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<FrameworkEntity[]> {
    const entity = session.user.entity;
    const skills = await this.getPrioritizedFrameworks(entity);

    return skills.slice(0, 20);
  }

  async getSuggestedSkillTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<SkillTestEntity[]> {
    const entity = session.user.entity;
    const skills = await this.getPrioritizedFrameworks(entity);
    const skillIds = skills.map((skill) => skill.id);

    const skillTests = await this.skillTestRepository.find({
      where: [
        {
          frameworks: { id: In(skillIds) },
        },
        {
          tags: { id: In(skillIds) },
        },
      ],
      relations: {
        tasks: { questions: true },
        frameworks: true,
        tags: true,
      },
      take: 3,
    });

    if (skillTests.length) {
      skillTests.forEach((test) => {
        test.tasks.forEach((task) => {
          task.questions.forEach((question) => {
            question.options.forEach((option) => {
              option.value = undefined;
            });
          });
        });
      });
    }

    return skillTests;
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
        tags: true,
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

      const selectedTask = skillTest.tasks.find((t) => t.id === task.id);

      task.questions.forEach((question) => {
        const selectedQuestion = selectedTask.questions.find(
          (q) => q.id === question.id,
        );

        question.options.forEach((option) => {
          const selectedOption = selectedQuestion.options.find(
            (o) => o.oid === option.oid,
          );

          option.value = selectedOption.value;
        });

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
    const tags = skillTest.tags;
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
      tags,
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

  private async getPrioritizedFrameworks(developer: DeveloperEntity) {
    const currentSkills =
      developer.skills
        ?.filter((skill) => !!skill.framework)
        ?.map((skill) => skill.framework) || [];
    const currentTags =
      developer.skills
        ?.filter((skill) => !!skill.history?.length)
        ?.map((skill) => skill.history.map((history) => history.tags).flat())
        .flat() || [];
    const experiencedSkills =
      developer.experiences
        ?.filter((project) => !!project.frameworks?.length)
        ?.map((project) => project.frameworks)
        .flat() || [];
    const projectSkills =
      developer.projects
        ?.filter((project) => !!project.frameworks?.length)
        ?.map((project) => project.frameworks)
        .flat() || [];

    const skills = [];

    [
      ...currentSkills,
      ...currentTags,
      ...experiencedSkills,
      ...projectSkills,
    ].forEach((skill) => {
      if (!skills.find((s) => s.id === skill.id)) {
        skills.push(skill);
      }
    });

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
