import { BadRequestException, Injectable } from '@nestjs/common';
import { EntityManager, ILike, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import { AdminTestDto, TaskDto, TestsFiltersDto } from './admin.dtos';
import { SkillTestTaskFileRepository } from 'src/entities/skill-test/skill-test_task-file.entity';
import { SkillTestTaskRepository } from 'src/entities/skill-test/skill-test_task.entity';
import { SkillTestTaskQuestionRepository } from 'src/entities/skill-test/skill-test_task-question.entity';

@Injectable()
export class AdminTestService {
  constructor(
    private readonly skillTestRepository: SkillTestRepository,
    private readonly skillTestTaskRepository: SkillTestTaskRepository,
    private readonly skillTestTaskFileRepository: SkillTestTaskFileRepository,
    private readonly skillTestTaskQuestionRepository: SkillTestTaskQuestionRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getTests(filters: TestsFiltersDto): Promise<SkillTestEntity[]> {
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

    if (filters.published) {
      const published = filters.published
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => c === 'published');

      where = { ...where, published: In(published) };
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks
        .split(',')
        .map((c) => Number(c.trim()))
        .filter(Boolean);

      where = { ...where, frameworks: { id: In(frameworks) } };
    }

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        frameworks: { name: ILike(`%${filters.search}%`) },
      });
    }

    if (!wheres.length) wheres.push(where);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    return this.skillTestRepository.find({
      where: wheres,
      order,
      skip,
      take: limit,
    });
  }

  async countTests(filters: TestsFiltersDto): Promise<number> {
    let where: any = {};
    const wheres = [];
    if (filters.published) {
      const published = filters.published
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => c === 'published');

      where = { ...where, published: In(published) };
    }

    if (filters.frameworks) {
      const frameworks = filters.frameworks
        .split(',')
        .map((c) => Number(c.trim()))
        .filter(Boolean);

      where = { ...where, frameworks: { id: In(frameworks) } };
    }

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });
      wheres.push({
        ...where,
        frameworks: { name: ILike(`%${filters.search}%`) },
      });
    }
    if (!wheres.length) wheres.push(where);
    return this.skillTestRepository.count({
      where: wheres,
    });
  }

  async getTest(id: SkillTestEntity['id']): Promise<SkillTestEntity> {
    const test = await this.skillTestRepository.findOne({
      where: { id },
      relations: {
        frameworks: true,
        tags: true,
        tasks: { files: true, questions: true },
      },
    });

    if (test) {
      test.tasks.forEach((task) => {
        task.questions.forEach((question) => {
          const options = question.options;

          if (options && options.length) {
            question.options = options.sort(() => Math.random() - 0.5);
          }
        });
      });
    }

    return test;
  }

  async createTest(test: AdminTestDto): Promise<TaskDto[]> {
    const frameworks = test.frameworks.filter((f) => f.id);
    const tags = test.tags.filter((f) => f.id);

    return this.entityTransactionService.transaction<TaskDto[]>(
      async (entityManager) => {
        const {
          skillTestRepository,
          skillTestTaskRepository,
          skillTestTaskQuestionRepository,
        } = this.transactionalRepositories(entityManager);

        const testEntity = await skillTestRepository.save({
          title: test.title,
          published: test.published,
          description: test.description,
          duration_minutes: test.duration_minutes,
          duration_hours: test.duration_hours,
          duration_days: test.duration_days,
          min_score: test.min_score,
          level: test.level,
          frameworks,
          tags,
        });

        const tasks = [];

        for (const task of test.tasks) {
          const taskEntity = await skillTestTaskRepository.save({
            name: task.name,
            description: task.description,
            points: task.points,
            index: task.index,
            skill_test: testEntity,
          });

          tasks.push({ ...task, id: taskEntity.id });

          for (const question of task.questions) {
            question.options.forEach((option, i) => {
              option.oid = i;
            });
            await skillTestTaskQuestionRepository.save({
              ...question,
              skill_test_task: taskEntity,
            });
          }
        }

        return tasks;
      },
    );
  }

  async updateTest(
    id: SkillTestEntity['id'],
    test: AdminTestDto,
  ): Promise<TaskDto[]> {
    const testEntity = await this.skillTestRepository.findOne({
      where: { id },
      relations: {
        frameworks: true,
        tags: true,
        tasks: { files: true, questions: true },
      },
    });

    if (!testEntity) throw new BadRequestException('Test is required');

    return this.entityTransactionService.transaction<TaskDto[]>(
      async (entityManager) => {
        const {
          skillTestRepository,
          skillTestTaskRepository,
          skillTestTaskQuestionRepository,
          skillTestTaskFileRepository,
        } = this.transactionalRepositories(entityManager);

        const frameworks = test.frameworks.filter((f) => f.id);
        const tags = test.tags.filter((f) => f.id);
        await skillTestRepository.save({
          id,
          published: test.published,
          title: test.title,
          description: test.description,
          duration_minutes: test.duration_minutes,
          duration_hours: test.duration_hours,
          duration_days: test.duration_days,
          min_score: test.min_score,
          level: test.level,
          frameworks,
          tags,
        });

        const tasks = [];

        const currentTasks = testEntity.tasks.map((t) => t.id);
        const deletedTasks = test.tasks.length
          ? currentTasks.filter(
              (id) =>
                !test.tasks
                  .filter((f) => !!f.id)
                  .map((f) => f.id)
                  .includes(id),
            )
          : currentTasks;

        if (deletedTasks.length) {
          await skillTestTaskRepository.delete({
            id: In(deletedTasks),
          });
        }

        const updatedTasks = currentTasks.filter(
          (id) => !deletedTasks.includes(id),
        );

        for (const task of updatedTasks) {
          const updatedTask = test.tasks.find((t) => t.id === task);
          const taskEntity = await skillTestTaskRepository.save({
            id: updatedTask.id,
            name: updatedTask.name,
            description: updatedTask.description,
            points: updatedTask.points,
            index: updatedTask.index,
          });

          await skillTestTaskQuestionRepository.delete({
            skill_test_task: { id: updatedTask.id },
          });

          for (const question of updatedTask.questions) {
            await skillTestTaskQuestionRepository.save({
              ...question,
              skill_test_task: taskEntity,
            });
          }

          tasks.push({ ...updatedTask, id: taskEntity.id });
        }

        const newTasks = test.tasks.filter((t) => !t.id);

        for (const task of newTasks) {
          const taskEntity = await skillTestTaskRepository.save({
            name: task.name,
            description: task.description,
            points: task.points,
            index: task.index,
            skill_test: testEntity,
          });

          if (task.files?.length) {
            // could happen if the task created by copying
            const alreadyUploadedFiles = task.files.filter(
              (f) =>
                f.location.startsWith('http://') ||
                f.location.startsWith('https://'),
            );

            if (alreadyUploadedFiles.length) {
              for (const file of alreadyUploadedFiles) {
                await skillTestTaskFileRepository.save({
                  name: file.name,
                  location: file.location,
                  skill_test_task: taskEntity,
                });
              }
            }
          }

          if (task.questions?.length) {
            for (const question of task.questions) {
              await skillTestTaskQuestionRepository.save({
                ...question,
                skill_test_task: taskEntity,
              });
            }
          }

          tasks.push({ ...task, id: taskEntity.id });
        }

        // console.log('currentTasks', currentTasks.length);
        // console.log('deletedTasks', deletedTasks.length);
        // console.log('updatedTasks', updatedTasks.length);
        // console.log('newTasks', newTasks.length);

        return tasks;
      },
    );
  }

  async uploadTaskFiles(taskId: number, files: any[]): Promise<void> {
    const task = await this.skillTestTaskRepository.findOne({
      where: { id: taskId },
    });

    if (!task) throw new BadRequestException('Task is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { skillTestTaskFileRepository } =
          this.transactionalRepositories(entityManager);

        if (files.length) {
          for (const file of files) {
            try {
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await skillTestTaskFileRepository.save({
                name: file.originalname,
                location: fileLocation,
                skill_test_task: task,
              });
            } catch (err) {
              console.error(err);
            }
          }
        }
      },
    );

    // const uploader = this.uploader.bind(this);

    // const inTenSeconds = new Date(new Date().getTime() + 10 * 1000);
    // NodeSchedule.scheduleJob(inTenSeconds, () => {
    //   uploader(files, test);
    // });
  }

  async deleteTests(ids: SkillTestEntity['id'][]): Promise<void> {
    await this.skillTestRepository.delete({
      id: In(ids),
    });
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      skillTestRepository:
        this.skillTestRepository.transactional(entityManager),
      skillTestTaskRepository:
        this.skillTestTaskRepository.transactional(entityManager),
      skillTestTaskFileRepository:
        this.skillTestTaskFileRepository.transactional(entityManager),
      skillTestTaskQuestionRepository:
        this.skillTestTaskQuestionRepository.transactional(entityManager),
    };
  }
}
