import { Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import {
  SkillTestWithQuestionsCount,
  TestsFiltersDto,
} from '../developer.dtos';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { In } from 'typeorm';

@Injectable()
export class DeveloperTestService {
  constructor(
    private readonly skillTestRepository: SkillTestRepository,
    private readonly developerRepository: DeveloperRepository,
  ) {}

  async getTests(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    filters: TestsFiltersDto,
  ): Promise<SkillTestWithQuestionsCount[]> {
    return this.queryTests(session.user.entity, filters);
  }

  async countTests(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    filters: TestsFiltersDto,
  ): Promise<number> {
    return this.queryCountTests(session.user.entity, filters);
  }

  async queryTests(
    developer: DeveloperEntity,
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
    const limit = parseInt(filters.limit || '99999');
    const skip = page * limit;
    query.skip(skip).take(limit);

    const suggested = await this.getPrioritizedFrameworks(developer);

    // Count framework occurrences for frequency-based scoring
    const frameworkCounts = new Map<number, number>();
    suggested.forEach((skill) => {
      const count = frameworkCounts.get(skill.id) || 0;
      frameworkCounts.set(skill.id, count + 1);
    });

    const uniqueSkillIds = Array.from(frameworkCounts.keys());

    if (uniqueSkillIds.length > 0) {
      // Build CASE statement for framework frequency scoring
      const frameworkScoreCase = Array.from(frameworkCounts.entries())
        .map(([frameworkId, count]) => `WHEN ${frameworkId} THEN ${count}`)
        .join(' ');

      query
        .addSelect(
          `(
            COALESCE((
              SELECT SUM(CASE stf."frameworksId" ${frameworkScoreCase} ELSE 0 END)
              FROM skill_tests_frameworks_frameworks stf
              WHERE stf."skillTestsId" = skill_test.id AND stf."frameworksId" IN (:...suggestedIds)
            ), 0) +
            COALESCE((
              SELECT SUM(CASE stt."frameworksId" ${frameworkScoreCase} ELSE 0 END)
              FROM skill_tests_tags_frameworks stt
              WHERE stt."skillTestsId" = skill_test.id AND stt."frameworksId" IN (:...suggestedIds)
            ), 0)
          )`,
          'framework_score',
        )
        .setParameter('suggestedIds', uniqueSkillIds)
        .orderBy('framework_score', 'DESC')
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

  async queryCountTests(
    developer: DeveloperEntity,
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

    // Apply the same framework frequency logic as getTests for consistent counting
    const suggested = await this.getPrioritizedFrameworks(developer);

    // Count framework occurrences for frequency-based scoring
    const frameworkCounts = new Map<number, number>();
    suggested.forEach((skill) => {
      const count = frameworkCounts.get(skill.id) || 0;
      frameworkCounts.set(skill.id, count + 1);
    });

    const uniqueSkillIds = Array.from(frameworkCounts.keys());

    if (uniqueSkillIds.length > 0) {
      // Build CASE statement for framework frequency scoring
      const frameworkScoreCase = Array.from(frameworkCounts.entries())
        .map(([frameworkId, count]) => `WHEN ${frameworkId} THEN ${count}`)
        .join(' ');

      query
        .addSelect(
          `(
            COALESCE((
              SELECT SUM(CASE stf."frameworksId" ${frameworkScoreCase} ELSE 0 END)
              FROM skill_tests_frameworks_frameworks stf
              WHERE stf."skillTestsId" = skill_test.id AND stf."frameworksId" IN (:...suggestedIds)
            ), 0) +
            COALESCE((
              SELECT SUM(CASE stt."frameworksId" ${frameworkScoreCase} ELSE 0 END)
              FROM skill_tests_tags_frameworks stt
              WHERE stt."skillTestsId" = skill_test.id AND stt."frameworksId" IN (:...suggestedIds)
            ), 0)
          )`,
          'framework_score',
        )
        .setParameter('suggestedIds', uniqueSkillIds);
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

  async getTestsByIds(
    ids: SkillTestEntity['id'][],
  ): Promise<SkillTestEntity[]> {
    return this.skillTestRepository.find({
      where: { id: In(ids) },
    });
  }

  async getSuggestedSkills(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<FrameworkEntity[]> {
    const entity = session.user.entity;
    const skills = await this.getPrioritizedFrameworks(entity);

    return skills
      .filter(
        (skill, index, self) =>
          self.findIndex((s) => s.id === skill.id) === index,
      )
      .slice(0, 20);
  }

  async getSuggestedSkillTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<SkillTestWithQuestionsCount[]> {
    const entity = session.user.entity;
    const skills = await this.getPrioritizedFrameworks(entity);

    // Count framework occurrences
    const frameworkCounts = new Map<number, number>();
    skills.forEach((skill) => {
      const count = frameworkCounts.get(skill.id) || 0;
      frameworkCounts.set(skill.id, count + 1);
    });

    const uniqueSkillIds = Array.from(frameworkCounts.keys());

    if (uniqueSkillIds.length === 0) {
      return [];
    }

    // Build CASE statement for framework scoring
    const frameworkScoreCase = Array.from(frameworkCounts.entries())
      .map(([frameworkId, count]) => `WHEN ${frameworkId} THEN ${count}`)
      .join(' ');

    // Get top 5 skill tests with scoring done in SQL
    const skillTests = await this.skillTestRepository
      .createQueryBuilder('skill_test')
      .leftJoinAndSelect('skill_test.tasks', 'tasks')
      .leftJoinAndSelect('tasks.questions', 'questions')
      .leftJoinAndSelect('skill_test.frameworks', 'frameworks')
      .leftJoinAndSelect('skill_test.tags', 'tags')
      .where('skill_test.published = :published', { published: true })
      .andWhere(
        `(EXISTS (
          SELECT 1 FROM skill_tests_frameworks_frameworks stf 
          WHERE stf."skillTestsId" = skill_test.id AND stf."frameworksId" IN (:...skillIds)
        ) OR EXISTS (
          SELECT 1 FROM skill_tests_tags_frameworks stt 
          WHERE stt."skillTestsId" = skill_test.id AND stt."frameworksId" IN (:...skillIds)
        ))`,
        { skillIds: uniqueSkillIds },
      )
      .addSelect(
        `(
          COALESCE((
            SELECT SUM(CASE stf."frameworksId" ${frameworkScoreCase} ELSE 0 END)
            FROM skill_tests_frameworks_frameworks stf
            WHERE stf."skillTestsId" = skill_test.id AND stf."frameworksId" IN (:...skillIds)
          ), 0) +
          COALESCE((
            SELECT SUM(CASE stt."frameworksId" ${frameworkScoreCase} ELSE 0 END)
            FROM skill_tests_tags_frameworks stt
            WHERE stt."skillTestsId" = skill_test.id AND stt."frameworksId" IN (:...skillIds)
          ), 0)
        )`,
        'framework_score',
      )
      .setParameter('skillIds', uniqueSkillIds)
      .orderBy('framework_score', 'DESC')
      .addOrderBy('skill_test.created_at', 'DESC')
      .take(3)
      .getMany();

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
        ?.filter((project) => !!project.frameworks?.length)
        ?.map((project) => project.frameworks)
        .flat() || [];
    const projectSkills =
      developer.projects
        ?.filter((project) => !!project.frameworks?.length)
        ?.map((project) => project.frameworks)
        .flat() || [];
    const employmentSkills =
      developer.employments
        ?.filter((employment) => !!employment.job?.frameworks?.length)
        ?.map((employment) => employment.job?.frameworks)
        .flat() || [];

    const allSkills = [
      ...currentSkills,
      ...historySkills,
      ...currentTags,
      ...experiencedSkills,
      ...projectSkills,
      ...employmentSkills,
    ];

    // Count occurrences of each framework
    const frameworkCounts = new Map<
      number,
      { framework: FrameworkEntity; count: number }
    >();

    allSkills.forEach((skill) => {
      const existing = frameworkCounts.get(skill.id);
      if (existing) {
        existing.count += 1;
      } else {
        frameworkCounts.set(skill.id, { framework: skill, count: 1 });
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
