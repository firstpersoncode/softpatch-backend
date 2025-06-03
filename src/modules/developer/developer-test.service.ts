import { Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { In } from 'typeorm';
import { SkillTestWithQuestionsCount, TestsFiltersDto } from './developer.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';

// import NodeSchedule from 'node-schedule';
@Injectable()
export class DeveloperTestService {
  constructor(private readonly skillTestRepository: SkillTestRepository) {}

  async getTests(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    filters: TestsFiltersDto,
  ): Promise<SkillTestWithQuestionsCount[]> {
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

    const skillTests = await query.getMany();

    const result: SkillTestWithQuestionsCount[] = [];

    if (skillTests.length) {
      skillTests.forEach((test) => {
        result.push({
          ...test,
          tasks: test.tasks.map((task) => ({
            ...task,
            questions: undefined,
            questions_count: task.questions.length,
          })),
        });
      });
    }

    return result as SkillTestWithQuestionsCount[];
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

  async getTest(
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
  ): Promise<SkillTestWithQuestionsCount[]> {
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

    const result: SkillTestWithQuestionsCount[] = [];

    if (skillTests.length) {
      skillTests.forEach((test) => {
        result.push({
          ...test,
          tasks: test.tasks.map((task) => ({
            ...task,
            questions: undefined,
            questions_count: task.questions.length,
          })),
        });
      });
    }

    return result;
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
}
