import { Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import { DeveloperSkillRepository } from 'src/entities/developer/developer_skill.entity';
import { DeveloperSkillHistoryRepository } from 'src/entities/developer/developer_skill-history.entity';
import { SkillTestTaskQuestionEntity } from 'src/entities/skill-test/skill-test_task-question.entity';
import { SkillTestTaskEntity } from 'src/entities/skill-test/skill-test_task.entity';

// Full-screen enforced tests.
// WebCam + single-screen recording (with consent).
// Tab-switch detection.
// Randomized questions or time-limited sections.

@Injectable()
export class DeveloperTestTakingService {
  constructor(
    private readonly skillTestRepository: SkillTestRepository,
    private readonly developerSkillRepository: DeveloperSkillRepository,
    private readonly developerSkillHistoryRepository: DeveloperSkillHistoryRepository,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async startTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
  ): Promise<void> {
    const skillTest = await this.skillTestRepository.findOne({
      where: { id: testId },
      relations: {
        frameworks: true,
        tags: true,
      },
    });

    if (!skillTest) {
      throw new Error('Skill test not found');
    }

    const currentTest = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: session.user.entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (currentTest) {
      await this.developerSkillHistoryRepository.update(
        { id: currentTest.id },
        { updated_at: new Date() },
      );
    } else {
      await this.developerSkillHistoryRepository.save({
        score: 0,
        status: 'pending',
        title: skillTest.title,
        level: skillTest.level,
        tasks: [],
        tags: skillTest.tags,
        developer: session.user.entity,
        skillTest,
        skill: null,
      });
    }
  }

  async getQuestion(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
    taskId: SkillTestTaskEntity['id'],
    questionId?: SkillTestTaskQuestionEntity['id'] | null,
  ): Promise<SkillTestTaskQuestionEntity | string> {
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

    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!skillTaken) {
      throw new Error('Skill test taken not found');
    }

    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    if (!questionId) {
      const unansweredQuestions = task.questions.filter(
        (q) =>
          !skillTaken.tasks.some(
            (t) => t.id === task.id && t.questions.some((q2) => q2.id === q.id),
          ),
      );

      if (unansweredQuestions.length === 0) {
        return 'next_task';
      }

      const randomIndex = Math.floor(
        Math.random() * unansweredQuestions.length,
      );
      return unansweredQuestions[randomIndex];
    }

    const question = task.questions.find((q) => q.id === questionId);

    if (!question) {
      throw new Error('Question not found');
    }

    question.options.forEach((option) => {
      option.value = undefined;
      option.selected = false; // just in case
    });

    return question;
  }

  async skipQuestion(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
    taskId: SkillTestTaskEntity['id'],
    questionId: SkillTestTaskQuestionEntity['id'],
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
    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });
    if (!skillTaken) {
      throw new Error('Skill test taken not found');
    }
    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new Error('Task not found');
    }
    const question = task.questions.find((q) => q.id === questionId);
    if (!question) {
      throw new Error('Question not found');
    }
    question.options.forEach((option) => {
      option.value = undefined; // reset the value
      option.selected = false; // reset the selection
    });

    const taskIndex = skillTaken.tasks.findIndex((t) => t.id === task.id);

    if (taskIndex !== -1) {
      const currTask = skillTaken.tasks[taskIndex];
      const currQuestions = currTask.questions;

      const existingQuestion = currQuestions.find((q) => q.id === question.id);
      if (existingQuestion) {
        existingQuestion.options = question.options;
        currQuestions[currQuestions.indexOf(existingQuestion)] =
          existingQuestion;
      } else {
        currQuestions.push(question);
      }

      const correctAnswers = currQuestions.filter(
        (q) => !!q.options.find((o) => !!o.selected && !!o.value),
      );

      const taskScorePercentage =
        (correctAnswers.length / currQuestions.length) * 100;

      currTask.score = Math.floor(taskScorePercentage);
      currTask.questions = currQuestions;
      skillTaken.tasks[taskIndex] = currTask;
    } else {
      const currQuestions = [question];

      skillTaken.tasks.push({
        id: task.id,
        name: task.name,
        points: task.points,
        score: 0,
        questions: currQuestions,
      });
    }

    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      {
        tasks: skillTaken.tasks,
        updated_at: new Date(),
      },
    );
  }

  async submitAnswer(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
    taskId: SkillTestTaskEntity['id'],
    questionId: SkillTestTaskQuestionEntity['id'],
    oid: number,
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
    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });
    if (!skillTaken) {
      throw new Error('Skill test taken not found');
    }

    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    const question = task.questions.find((q) => q.id === questionId);

    if (!question) {
      throw new Error('Question not found');
    }

    question.options.forEach((o) => {
      if (o.oid === oid) {
        o.selected = true;
      }
    });

    const taskIndex = skillTaken.tasks.findIndex((t) => t.id === task.id);

    if (taskIndex !== -1) {
      const currTask = skillTaken.tasks[taskIndex];
      const currQuestions = currTask.questions;

      const existingQuestion = currQuestions.find((q) => q.id === question.id);
      if (existingQuestion) {
        existingQuestion.options = question.options;
        currQuestions[currQuestions.indexOf(existingQuestion)] =
          existingQuestion;
      } else {
        currQuestions.push(question);
      }

      const correctAnswers = currQuestions.filter(
        (q) => !!q.options.find((o) => !!o.selected && !!o.value),
      );

      const taskScorePercentage =
        (correctAnswers.length / currQuestions.length) * 100;

      currTask.score = Math.floor(taskScorePercentage);
      currTask.questions = currQuestions;
      skillTaken.tasks[taskIndex] = currTask;
    } else {
      const currQuestions = [question];

      const isCorrectAnswer = !!question.options.find(
        (o) => !!o.selected && !!o.value,
      );

      const taskScorePercentage =
        ((isCorrectAnswer ? 1 : 0) / task.questions.length) * 100;

      skillTaken.tasks.push({
        id: task.id,
        name: task.name,
        points: task.points,
        score: Math.floor(taskScorePercentage),
        questions: currQuestions,
      });
    }

    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      {
        tasks: skillTaken.tasks,
        updated_at: new Date(),
      },
    );
  }

  async submitTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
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

    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!skillTaken) {
      throw new Error('Skill test taken not found');
    }

    await this.entityTransactionService.transaction(
      async (entityManager: EntityManager) => {
        const { developerSkillRepository, developerSkillHistoryRepository } =
          this.transactionalRepositories(entityManager);

        // remove the pending skill test history
        await developerSkillHistoryRepository.delete({
          id: skillTaken.id,
          developer: { id: entity.id },
          skillTest: { id: skillTest.id },
          status: 'pending',
        });

        const totalTasksScore = skillTaken.tasks.reduce(
          (acc, task) => acc + (task.score ?? 0),
          0,
        );

        const score = Math.floor(totalTasksScore / skillTaken.tasks.length);
        const frameworks = skillTest.frameworks;

        for (const framework of frameworks) {
          let skill = await developerSkillRepository.findOne({
            where: {
              developer: { id: entity.id },
              framework: { id: framework.id },
            },
            relations: { history: true },
          });

          if (skill) {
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
            skill = await developerSkillRepository.save({
              developer: entity,
              name: framework.name,
              framework,
              score,
            });
          }

          await developerSkillHistoryRepository.save({
            title: skillTaken.title,
            level: skillTaken.level,
            tasks: skillTaken.tasks,
            tags: skillTaken.tags,
            developer: session.user.entity,
            skillTest,

            score,
            status: score >= (skillTest.min_score ?? 50) ? 'pass' : 'fail',
            updated_at: new Date(),
            skill,
          });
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
