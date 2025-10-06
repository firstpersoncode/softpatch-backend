import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import { DeveloperSkillEntity } from 'src/entities/developer/developer_skill.entity';
import {
  DeveloperSkillHistoryEntity,
  DeveloperSkillHistoryRepository,
  DeveloperSkillTaskHistoryLogs,
} from 'src/entities/developer/developer_skill-history.entity';
import { SkillTestTaskQuestionEntity } from 'src/entities/skill-test/skill-test_task-question.entity';
import { SkillTestTaskEntity } from 'src/entities/skill-test/skill-test_task.entity';
import { SkillTestResultDto } from '../developer.dtos';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { PipelineCandidateStatusEntity } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { AgencyRepository } from 'src/entities/agency/agency.entity';
import { ResendService } from 'src/services/resend.service';
import * as schedule from 'node-schedule';
@Injectable()
export class DeveloperTestTakingService {
  constructor(
    private readonly skillTestRepository: SkillTestRepository,
    private readonly developerSkillHistoryRepository: DeveloperSkillHistoryRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly resendService: ResendService,
  ) {}

  async getOnGoingTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<DeveloperSkillHistoryEntity[]> {
    const entity = session.user.entity;
    const onGoingTests = await this.developerSkillHistoryRepository.find({
      where: {
        developer: { id: entity.id },
        status: 'pending',
      },
      relations: {
        skillTest: true,
      },
    });

    return onGoingTests;
  }

  async startTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
  ): Promise<SkillTestEntity> {
    const skillTest = await this.skillTestRepository.findOne({
      where: { id: testId },
      relations: {
        tags: true,
        tasks: { files: true },
      },
    });

    if (!skillTest) {
      throw new BadRequestException('Skill test not found');
    }

    const currentTest = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: session.user.entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    const now = new Date();

    if (currentTest) {
      currentTest.logs.push({
        type: 'test',
        title: 'Skill Test Resumed',
        message: `User has resumed the skill test for ${skillTest.title} at ${new Date().toISOString()}.`,
        created_at: now,
      });
      await this.developerSkillHistoryRepository.update(
        { id: currentTest.id },
        { updated_at: now, logs: currentTest.logs },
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
        logs: [
          {
            type: 'test',
            title: 'Skill Test Started',
            message: `User has started the skill test for ${skillTest.title} at ${now.toISOString()}.`,
            created_at: now,
          },
        ],
      });
    }

    return { ...skillTest, created_at: currentTest?.created_at ?? now };
  }

  async getTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
  ): Promise<SkillTestEntity> {
    const skillTest = await this.skillTestRepository.findOne({
      where: { id: testId },
      relations: {
        tags: true,
        tasks: { files: true },
      },
    });

    if (!skillTest) {
      throw new BadRequestException('Skill test not found');
    }

    const currentTest = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: session.user.entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!currentTest) {
      throw new BadRequestException('Skill test not started');
    }

    const now = new Date();

    currentTest.logs.push({
      type: 'test',
      title: 'Skill Test Accessed',
      message: `User has accessed the skill test for ${skillTest.title} at ${new Date().toISOString()}.`,
      created_at: now,
    });

    await this.developerSkillHistoryRepository.update(
      { id: currentTest.id },
      { updated_at: now, logs: currentTest.logs },
    );

    return { ...skillTest, created_at: currentTest?.created_at ?? now };
  }

  async setLog(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
    log: DeveloperSkillTaskHistoryLogs,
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
      throw new BadRequestException('Skill test not found');
    }

    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }

    skillTaken.logs.push(log);
    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      { updated_at: new Date(), logs: skillTaken.logs },
    );
  }

  async getTask(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
  ): Promise<SkillTestTaskEntity | string> {
    const entity = session.user.entity;
    const skillTest = await this.skillTestRepository.findOne({
      where: { id: testId },
      relations: {
        tasks: { questions: true, files: true },
        frameworks: true,
        tags: true,
      },
    });
    if (!skillTest) {
      throw new BadRequestException('Skill test not found');
    }
    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });
    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }

    const currTasks = skillTaken.tasks;
    let nextTask: SkillTestTaskEntity;

    if (currTasks.length === 0) {
      nextTask = skillTest.tasks[0];
    } else {
      const unfinishedTasks = skillTest.tasks.filter(
        (task) =>
          !currTasks.some((t) => t.id === task.id) ||
          currTasks.some(
            (t) =>
              t.id === task.id &&
              (t.questions.length < task.questions.length ||
                t.questions.some((q) => !q.options.some((o) => o.selected))),
          ),
      );

      if (!unfinishedTasks.length) {
        return 'tasks_finished';
      }

      nextTask = unfinishedTasks[0];

      nextTask.questions.forEach((question) => {
        question.options.forEach((option) => {
          option.value = undefined; // reset the value
          option.selected = false; // reset the selection
        });
      });
    }

    const existingTask = currTasks.find((t) => t.id === nextTask.id);
    if (!existingTask) {
      currTasks.push({
        id: nextTask.id,
        name: nextTask.name,
        points: nextTask.points,
        score: 0,
        questions: [],
      });
    }

    skillTaken.logs.push({
      type: 'task',
      title: 'Task Accessed',
      message: `User has accessed the task ID: ${nextTask.id} "${nextTask.name}" at ${new Date().toISOString()}.`,
      created_at: new Date(),
    });

    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      {
        updated_at: new Date(),
        logs: skillTaken.logs,
        tasks: currTasks,
      },
    );

    return nextTask;
  }

  async getHistory(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
    taskId: SkillTestTaskEntity['id'],
  ): Promise<{ answered: any[]; skipped: any[] }> {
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
      throw new BadRequestException('Skill test not found');
    }
    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }

    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new BadRequestException('Task not found');
    }

    const currTask = skillTaken.tasks.find((t) => t.id === task.id);
    if (!currTask) {
      throw new BadRequestException('Task not found in skill taken history');
    }

    const answered = currTask.questions.filter((q) =>
      q.options.some((o) => o.selected),
    );

    const skipped = currTask.questions.filter(
      (q) => !answered.some((a) => a.id === q.id),
    );

    answered.forEach((q) => {
      q.options.forEach((o) => {
        o.value = undefined; // reset the value
      });

      q.options = q.options
        .map((option) => ({ ...option }))
        .sort(() => Math.random() - 0.5);
    });

    skipped.forEach((q) => {
      q.options.forEach((o) => {
        o.value = undefined; // reset the value
      });

      q.options = q.options
        .map((option) => ({ ...option }))
        .sort(() => Math.random() - 0.5);
    });

    return { answered, skipped };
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
      throw new BadRequestException('Skill test not found');
    }

    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }

    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new BadRequestException('Task not found');
    }

    let nextQuestion: SkillTestTaskQuestionEntity | null = null;

    if (!questionId) {
      let unansweredQuestions = task.questions.filter((q) => {
        const selectedTask = skillTaken.tasks.find((t) => t.id === task.id);
        if (!selectedTask) {
          return true; // If the task is not found in skillTaken, consider the question unanswered
        }
        const questions = selectedTask.questions;
        if (!questions?.length) {
          return true; // If there are no questions, consider the question unanswered
        }
        const currentQuestion = questions.find((q2) => q2.id === q.id);

        return !currentQuestion;
      });

      if (unansweredQuestions.length === 0) {
        const skippedQuestions = task.questions.filter((q) => {
          const selectedTask = skillTaken.tasks.find((t) => t.id === task.id);
          if (!selectedTask) {
            return true; // If the task is not found in skillTaken, consider the question skipped
          }
          const questions = selectedTask.questions;
          if (!questions?.length) {
            return true; // If there are no questions, consider the question skipped
          }
          const currentQuestion = questions.find((q2) => q2.id === q.id);
          if (!currentQuestion) {
            return true; // If the question is not found in the current task, consider it skipped
          }
          return !currentQuestion.options.some((o) => o.selected); // Check if the question has no selected options
        });

        if (skippedQuestions.length === 0) {
          return 'next_task';
        }

        unansweredQuestions = skippedQuestions;
      }

      const randomIndex = Math.floor(
        Math.random() * unansweredQuestions.length,
      );

      nextQuestion = unansweredQuestions[randomIndex];
    } else {
      const question = task.questions.find((q) => q.id === questionId);

      if (!question) {
        throw new BadRequestException('Question not found');
      }

      nextQuestion = question;
    }

    skillTaken.logs.push({
      type: 'question',
      title: 'Question Accessed',
      message: `User has accessed the question ID: ${nextQuestion.id} "${nextQuestion.description
        .replace(/<[^>]*>/g, '')
        .slice(
          0,
          10,
        )}..." in task ${task.name} at ${new Date().toISOString()}.`,
      created_at: new Date(),
    });

    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      {
        updated_at: new Date(),
        logs: skillTaken.logs,
      },
    );

    nextQuestion.options.forEach((option) => {
      option.value = undefined;
      option.selected = false; // just in case
    });

    nextQuestion.options = nextQuestion.options
      .map((option) => ({ ...option }))
      .sort(() => Math.random() - 0.5);

    return nextQuestion;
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
      throw new BadRequestException('Skill test not found');
    }
    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });
    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }
    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new BadRequestException('Task not found');
    }
    const question = task.questions.find((q) => q.id === questionId);
    if (!question) {
      throw new BadRequestException('Question not found');
    }
    question.options.forEach((option) => {
      option.value = undefined; // reset the value
      option.selected = false; // reset the selection
    });

    const taskIndex = skillTaken.tasks.findIndex((t) => t.id === task.id);
    if (taskIndex === -1) {
      throw new BadRequestException('Task not found in skill taken history');
    }

    const currTask = skillTaken.tasks[taskIndex];
    const currQuestions = currTask.questions;

    const existingQuestion = currQuestions.find((q) => q.id === question.id);
    if (existingQuestion) {
      existingQuestion.options = question.options;
      currQuestions[currQuestions.indexOf(existingQuestion)] = existingQuestion;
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

    skillTaken.logs.push({
      type: 'question',
      title: 'Question Skipped',
      message: `User has skipped the question ID: ${question.id} "${question.description.replace(/<[^>]*>/g, '').substring(0, 10)}..." in task ${task.name} at ${new Date().toISOString()}.`,
      created_at: new Date(),
    });

    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      {
        tasks: skillTaken.tasks,
        updated_at: new Date(),
        logs: skillTaken.logs,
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
      throw new BadRequestException('Skill test not found');
    }
    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });
    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }

    const task = skillTest.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new BadRequestException('Task not found');
    }

    const question = task.questions.find((q) => q.id === questionId);

    if (!question) {
      throw new BadRequestException('Question not found');
    }

    question.options.forEach((o) => {
      if (o.oid === oid) {
        o.selected = true;
      }
    });

    const taskIndex = skillTaken.tasks.findIndex((t) => t.id === task.id);

    if (taskIndex === -1) {
      throw new BadRequestException('Task not found in skill taken history');
    }

    const currTask = skillTaken.tasks[taskIndex];
    const currQuestions = currTask.questions;

    const existingQuestion = currQuestions.find((q) => q.id === question.id);
    if (existingQuestion) {
      existingQuestion.options = question.options;
      currQuestions[currQuestions.indexOf(existingQuestion)] = existingQuestion;
    } else {
      currQuestions.push({
        ...question,
        index: currQuestions.length,
      });
    }

    const correctAnswers = currQuestions.filter(
      (q) => !!q.options.find((o) => !!o.selected && !!o.value),
    );

    const taskScorePercentage =
      (correctAnswers.length / currQuestions.length) * 100;

    currTask.score = Math.floor(taskScorePercentage);
    currTask.questions = currQuestions;
    skillTaken.tasks[taskIndex] = currTask;

    skillTaken.logs.push({
      type: 'question',
      title: 'Question Answered',
      message: `User has answered the question ID: ${question.id} "${question.description
        .replace(/<[^>]*>/g, '')
        .substring(
          0,
          10,
        )}..." in task ${task.name} with OID: ${question.options.find((o) => o.selected)?.oid} "${question.options.find((o) => o.selected)?.case.substring(0, 10)}..." at ${new Date().toISOString()}.`,
      created_at: new Date(),
    });

    await this.developerSkillHistoryRepository.update(
      { id: skillTaken.id },
      {
        tasks: skillTaken.tasks,
        updated_at: new Date(),
        logs: skillTaken.logs,
      },
    );
  }

  async submitTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testId: SkillTestEntity['id'],
  ): Promise<DeveloperSkillHistoryEntity['id'][]> {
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
      throw new BadRequestException('Skill test not found');
    }

    const skillTaken = await this.developerSkillHistoryRepository.findOne({
      where: {
        developer: { id: entity.id },
        skillTest: { id: skillTest.id },
        status: 'pending',
      },
    });

    if (!skillTaken) {
      throw new BadRequestException('Skill test taken not found');
    }

    const historyIds = [];
    const candidatesSubmittedTest = [];

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const developerSkillRepository =
          entityManager.getRepository(DeveloperSkillEntity);
        const developerSkillHistoryRepository = entityManager.getRepository(
          DeveloperSkillHistoryEntity,
        );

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

        const violations = skillTaken.logs.filter(
          (log) => log.type === 'violation',
        );

        const penaltyScore = violations.length * 5; // e.g., 5 points penalty per violation

        const score =
          Math.floor(totalTasksScore / skillTaken.tasks.length) - penaltyScore;

        const testResult =
          score >= (skillTest.min_score ?? 50) ? 'pass' : 'fail';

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

          skillTaken.logs.push({
            type: 'test',
            title: 'Skill Test Completed',
            message: `User has completed the skill test ${skillTest.title} for ${framework.name} with a score of ${score} at ${new Date().toISOString()}.`,
            created_at: new Date(),
          });

          const savedHistory = await developerSkillHistoryRepository.save({
            title: skillTaken.title,
            level: skillTaken.level,
            tasks: skillTaken.tasks,
            tags: skillTaken.tags,
            logs: skillTaken.logs,
            developer: session.user.entity,
            skillTest,

            score,
            status: testResult,
            updated_at: new Date(),
            skill,
          });

          historyIds.push(savedHistory.id);
        }

        // check if there is any pipeline candidate with test_scheduled status for method "system" for this user and test
        // if yes, update the status to test_completed with the test result
        // this is to handle the case where the developer is taking the test as part of a pipeline
        // and we want to update the pipeline candidate status accordingly
        const pipelineCandidateRepository = entityManager.getRepository(
          PipelineCandidateEntity,
        );
        // find all pipeline candidates for this developer with test_scheduled status and not finished pipeline
        const candidates = await pipelineCandidateRepository.find({
          where: {
            developer: { id: entity.id },
            pipeline: { finished: false },
            // logs: {
            //   status: 'test_scheduled',
            // },
          },
          relations: { logs: true, pipeline: { organization: true } },
          order: { logs: { created_at: 'ASC' } },
        });

        if (candidates.length) {
          const skillTestScheduled = candidates.filter((candidate) => {
            const lastLog = candidate.logs[candidate.logs.length - 1];
            if (lastLog.status !== 'test_scheduled') {
              return false;
            }

            return (
              lastLog.feedback?.type.includes('test-schedule-slot') &&
              lastLog.feedback?.data?.method === 'system' &&
              lastLog.feedback?.data?.testIds
                ?.map(String)
                ?.includes(String(skillTest.id))
            );
          });

          if (skillTestScheduled.length) {
            const pipelineCandidateStatusRepository =
              entityManager.getRepository(PipelineCandidateStatusEntity);
            for (const candidate of skillTestScheduled) {
              const lastLog = candidate.logs[candidate.logs.length - 1];

              const submission = {
                testId: skillTest.id,
                date: new Date().toISOString(),
                score,
                penaltyScore,
                violations,
                status: testResult,
              };

              const submissions = lastLog.feedback.data.submission || [];
              const existingSubmissionIndex = submissions.findIndex(
                (s) => s.testId === skillTest.id,
              );
              if (existingSubmissionIndex !== -1) {
                submissions[existingSubmissionIndex] = submission;
              } else {
                submissions.push(submission);
              }

              if (lastLog.feedback.type.includes('submitted')) {
                await pipelineCandidateStatusRepository.update(
                  { id: lastLog.id },
                  {
                    feedback: {
                      ...lastLog.feedback,
                      data: {
                        ...lastLog.feedback.data,
                        submission: submissions,
                      },
                    },
                  },
                );
              } else {
                await pipelineCandidateStatusRepository.save({
                  candidate,
                  status: 'test_scheduled',
                  owner: session.user,
                  feedback: {
                    type: 'test-schedule-slot-submitted',
                    data: {
                      ...lastLog.feedback.data,
                      submission: submissions,
                    },
                  },
                  message: 'Test Submitted',
                });
              }

              candidatesSubmittedTest.push(candidate);
            }
          }
        }
      },
    );

    if (candidatesSubmittedTest.length > 0) {
      const templates = [];
      for (const candidate of candidatesSubmittedTest) {
        const pipeline = candidate.pipeline;

        const agencies = await this.agencyRepository.find({
          where: {
            organization: { id: pipeline.organization.id },
            roles: { role: In(['leader', 'manager', 'recruiter']) },
          },
          relations: {
            user: true,
          },
        });

        for (const agency of agencies) {
          const emailTemplate = {
            subject: `Candidate ${session.user.username} has submitted the skill test`,
            to: agency.user.username,
            html: {
              header: `Candidate ${session.user.username} has submitted the skill test!`,
              body: `
                      <p style="text-align:center;font-size:18px;font-weight:600;">Open up your active pipeline to track the candidate's progress.</p>
                      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_AGENCY_URI}/hiring/pipeline/${pipeline.id}?candidate=${candidate.id}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Open Pipeline</button></a></div>
                      `,
              // banner: 'hiring_submittedskilltest.png',
            },
          };

          templates.push(emailTemplate);
        }
      }

      const executeTime = new Date(Date.now() + 1000);
      schedule.scheduleJob(executeTime, async () => {
        for (const template of templates) {
          try {
            await this.resendService.send(template);
            await new Promise((resolve) => setTimeout(resolve, 1000));
          } catch (err) {
            // throw new InternalServerErrorException(err.message);
            console.log(err.message);
            continue;
          }
        }
      });
    }

    return historyIds;
  }

  async getResults(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    testIds: DeveloperSkillHistoryEntity['id'][],
  ): Promise<SkillTestResultDto> {
    const entity = session.user.entity;
    const finishedTests = await this.developerSkillHistoryRepository.find({
      where: {
        id: In(testIds),
        developer: { id: entity.id },
      },
      relations: {
        skill: { framework: true },
      },
    });

    const results: SkillTestResultDto = {};

    if (finishedTests.length) {
      results.title = finishedTests[0].title;
      results.level = finishedTests[0].level;
      results.score = finishedTests[0].score;
      results.logs = finishedTests[0].logs;
      results.status = finishedTests[0].status;
      results.created_at = finishedTests[0].created_at;
      results.updated_at = finishedTests[0].updated_at;
      results.skills = finishedTests.map((test) => test.skill);
    }

    return results;
  }
}
