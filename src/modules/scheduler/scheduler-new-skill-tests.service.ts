import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as schedule from 'node-schedule';
import { NotificationRepository } from 'src/entities/notification.entity';
import { UserRepository } from 'src/entities/user.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { EntityManager, MoreThanOrEqual } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperSkillRepository } from 'src/entities/developer/developer_skill.entity';
import { DeveloperRepository } from 'src/entities/developer/developer.entity';
import { DeveloperExperienceRepository } from 'src/entities/developer/developer_experience.entity';
import { DeveloperProjectRepository } from 'src/entities/developer/developer_project.entity';
import { SkillTestRepository } from 'src/entities/skill-test/skill-test.entity';
import { subDays } from 'date-fns';

// Constants
const SCHEDULER_CONFIG = {
  CRON_EXPRESSION: '0 9 * * *', // Every days at 9:00 AM
  SKILL_TEST_CHECK_DAYS: 3, // Check for new skill tests from 3 days ago
  //   CRON_EXPRESSION: '* * * * *', // Every minute
  //   SKILL_TEST_CHECK_DAYS: 1000, // Check for new skill tests from 1000 days ago
} as const;

const NOTIFICATION_CONFIG = {
  NAME: 'NEW_SKILL_TESTS_NOTIFICATION',
  TYPES: 'APP,EMAIL',
  EMAIL_TYPE_FILTER: '%EMAIL%',
  SUBJECT: 'New Skill Tests Available - Test Your Skills!',
} as const;

// Types
interface MatchedSkillTest {
  skillTest: any;
  matchScore: number;
  matchedFrameworks: string[];
  matchedTags: string[];
}

interface EligibleUser {
  user: any;
  matchedSkillTests: MatchedSkillTest[];
}

interface EmailTemplate {
  subject: string;
  to: string;
  html: string;
}

interface UserMatchData {
  user: any;
  frameworkIds: number[];
  tagIds: number[];
  frameworkNames: string[];
  tagNames: string[];
}

@Injectable()
export class SchedulerNewSkillTestsService
  implements OnModuleInit, OnModuleDestroy
{
  private schedulers: schedule.Job[] = [];

  constructor(
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly developerSkillRepository: DeveloperSkillRepository,
    private readonly developerExperienceRepository: DeveloperExperienceRepository,
    private readonly developerProjectRepository: DeveloperProjectRepository,
    private readonly skillTestRepository: SkillTestRepository,
    private readonly notificationRepository: NotificationRepository,
    private readonly sendgridService: SendgridService,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  onModuleInit() {
    this.initScheduledTasks();
  }

  onModuleDestroy() {
    this.destroyScheduledTasks();
  }

  private initScheduledTasks() {
    const newSkillTestsScheduler = schedule.scheduleJob(
      SCHEDULER_CONFIG.CRON_EXPRESSION,
      (now: Date) => this.newSkillTestsNotification(now),
    );
    this.schedulers.push(newSkillTestsScheduler);
    console.log(
      'New skill tests notification scheduler initialized to run every 3 days at 9:00 AM',
    );
  }

  async newSkillTestsNotification(now: Date) {
    console.log(`New skill tests notification task triggered at ${now}`);

    try {
      const newSkillTests = await this.getNewSkillTests(now);

      if (newSkillTests.length === 0) {
        console.log('No new skill tests found');
        return;
      }

      console.log(`Found ${newSkillTests.length} new skill tests`);

      const eligibleUsers = await this.getEligibleUsers(newSkillTests);

      if (eligibleUsers.length === 0) {
        console.log('No eligible users found for new skill tests notification');
        return;
      }

      console.log(
        `Found ${eligibleUsers.length} developers who match the new skill tests`,
      );

      await this.sendNotificationsToUsers(eligibleUsers);
    } catch (error) {
      console.error('Error in new skill tests notification task:', error);
    }
  }

  private async getNewSkillTests(now: Date) {
    const threeDaysAgo = subDays(now, SCHEDULER_CONFIG.SKILL_TEST_CHECK_DAYS);

    return this.skillTestRepository.find({
      where: {
        published: true,
        created_at: MoreThanOrEqual(threeDaysAgo),
      },
      relations: {
        frameworks: true,
        tags: true,
      },
      order: {
        created_at: 'DESC',
      },
    });
  }

  private async getEligibleUsers(
    newSkillTests: any[],
  ): Promise<EligibleUser[]> {
    if (newSkillTests.length === 0) {
      return [];
    }

    // Extract all framework and tag IDs from new skill tests
    const allFrameworkIds = new Set<number>();
    const allTagIds = new Set<number>();

    newSkillTests.forEach((test) => {
      test.frameworks?.forEach((f: any) => allFrameworkIds.add(f.id));
      test.tags?.forEach((t: any) => allTagIds.add(t.id));
    });

    if (allFrameworkIds.size === 0 && allTagIds.size === 0) {
      return [];
    }

    // Get users who have matching frameworks or tags in one efficient query
    const matchingUsers = await this.findUsersWithMatchingSkills(
      Array.from(allFrameworkIds),
      Array.from(allTagIds),
    );

    if (matchingUsers.length === 0) {
      return [];
    }

    console.log(`Found ${matchingUsers.length} users with potential matches`);

    // Process matches for each user
    const eligibleUsers: EligibleUser[] = [];

    for (const userMatch of matchingUsers) {
      const matchedSkillTests = this.calculateSkillTestMatches(
        userMatch,
        newSkillTests,
      );

      if (matchedSkillTests.length > 0) {
        eligibleUsers.push({
          user: userMatch.user,
          matchedSkillTests,
        });
      }
    }

    return eligibleUsers;
  }

  private async findUsersWithMatchingSkills(
    frameworkIds: number[],
    tagIds: number[],
  ): Promise<UserMatchData[]> {
    // Build a more efficient query to find users with matching skills
    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .where('user.entity_role = :role', { role: 'developer' });

    // Add condition for users who have any of the matching frameworks or tags
    const conditions: string[] = [];
    const parameters: any = {};

    if (frameworkIds.length > 0) {
      parameters.frameworkIds = frameworkIds;

      // Users with skills having matching frameworks
      conditions.push(`
        EXISTS (
          SELECT 1 FROM developer_skills ds 
          INNER JOIN developers d1 ON d1.id = ds."developerId"
          WHERE d1."userId" = user.id AND ds."frameworkId" IN (:...frameworkIds)
        )
      `);

      // Users with experiences having matching frameworks
      conditions.push(`
        EXISTS (
          SELECT 1 FROM developer_experiences_frameworks_frameworks def 
          INNER JOIN developer_experiences de ON de.id = def."developerExperiencesId"
          INNER JOIN developers d2 ON d2.id = de."developerId"
          WHERE d2."userId" = user.id AND def."frameworksId" IN (:...frameworkIds)
        )
      `);

      // Users with projects having matching frameworks
      conditions.push(`
        EXISTS (
          SELECT 1 FROM developer_projects_frameworks_frameworks dpf 
          INNER JOIN developer_projects dp ON dp.id = dpf."developerProjectsId"
          INNER JOIN developers d3 ON d3.id = dp."developerId"
          WHERE d3."userId" = user.id AND dpf."frameworksId" IN (:...frameworkIds)
        )
      `);
    }

    if (tagIds.length > 0) {
      parameters.tagIds = tagIds;

      // Users with skill history having matching tags (frameworks used as tags)
      conditions.push(`
        EXISTS (
          SELECT 1 FROM developer_skill_history_tags_frameworks dsht 
          INNER JOIN developer_skill_history dsh ON dsh.id = dsht."developerSkillHistoryId"
          INNER JOIN developer_skills ds2 ON ds2.id = dsh."skillId"
          INNER JOIN developers d4 ON d4.id = ds2."developerId"
          WHERE d4."userId" = user.id AND dsht."frameworksId" IN (:...tagIds)
        )
      `);
    }

    if (conditions.length === 0) {
      return [];
    }

    queryBuilder.andWhere(`(${conditions.join(' OR ')})`, parameters);

    const users = await queryBuilder.getMany();

    if (users.length === 0) {
      return [];
    }

    // Get detailed framework and tag data for ALL users in one efficient batch
    const userIds = users.map((user) => user.id);

    // Get all frameworks and tags for all users in parallel batch queries
    const [
      skillFrameworks,
      experienceFrameworks,
      projectFrameworks,
      historyTags,
    ] = await Promise.all([
      // Get all skill frameworks for all users
      this.userRepository.query(
        `
        SELECT d."userId", ds."frameworkId" as framework_id
        FROM developer_skills ds
        INNER JOIN developers d ON d.id = ds."developerId"
        WHERE d."userId" = ANY($1) AND ds."frameworkId" IS NOT NULL
      `,
        [userIds],
      ),

      // Get all experience frameworks for all users
      this.userRepository.query(
        `
        SELECT d."userId", def."frameworksId" as framework_id
        FROM developer_experiences_frameworks_frameworks def
        INNER JOIN developer_experiences de ON de.id = def."developerExperiencesId"
        INNER JOIN developers d ON d.id = de."developerId"
        WHERE d."userId" = ANY($1)
      `,
        [userIds],
      ),

      // Get all project frameworks for all users
      this.userRepository.query(
        `
        SELECT d."userId", dpf."frameworksId" as framework_id
        FROM developer_projects_frameworks_frameworks dpf
        INNER JOIN developer_projects dp ON dp.id = dpf."developerProjectsId"
        INNER JOIN developers d ON d.id = dp."developerId"
        WHERE d."userId" = ANY($1)
      `,
        [userIds],
      ),

      // Get all skill history tags for all users
      this.userRepository.query(
        `
        SELECT d."userId", dsht."frameworksId" as framework_id
        FROM developer_skill_history_tags_frameworks dsht
        INNER JOIN developer_skill_history dsh ON dsh.id = dsht."developerSkillHistoryId"
        INNER JOIN developer_skills ds ON ds.id = dsh."skillId"
        INNER JOIN developers d ON d.id = ds."developerId"
        WHERE d."userId" = ANY($1)
      `,
        [userIds],
      ),
    ]);

    // Build lookup maps for efficient data assembly
    const userFrameworkMap = new Map<number, Set<number>>();
    const userTagMap = new Map<number, Set<number>>();

    // Initialize maps for all users
    userIds.forEach((userId) => {
      userFrameworkMap.set(userId, new Set<number>());
      userTagMap.set(userId, new Set<number>());
    });

    // Populate framework data
    [...skillFrameworks, ...experienceFrameworks, ...projectFrameworks].forEach(
      (row: any) => {
        const userId = parseInt(row.userId);
        const frameworkId = parseInt(row.framework_id);
        if (userId && frameworkId) {
          userFrameworkMap.get(userId)?.add(frameworkId);
        }
      },
    );

    // Populate tag data
    historyTags.forEach((row: any) => {
      const userId = parseInt(row.userId);
      const tagId = parseInt(row.framework_id);
      if (userId && tagId) {
        userTagMap.get(userId)?.add(tagId);
      }
    });

    // Build the result array
    const userMatchData: UserMatchData[] = users.map((user) => ({
      user,
      frameworkIds: Array.from(userFrameworkMap.get(user.id) || []),
      tagIds: Array.from(userTagMap.get(user.id) || []),
      frameworkNames: [],
      tagNames: [],
    }));

    return userMatchData;
  }

  private calculateSkillTestMatches(
    userMatch: UserMatchData,
    newSkillTests: any[],
  ): MatchedSkillTest[] {
    const matchedTests: MatchedSkillTest[] = [];

    for (const skillTest of newSkillTests) {
      const testFrameworkIds =
        skillTest.frameworks?.map((f: any) => f.id) || [];
      const testTagIds = skillTest.tags?.map((t: any) => t.id) || [];

      const matchedFrameworks: string[] = [];
      const matchedTags: string[] = [];
      let matchScore = 0;

      // Check framework matches
      for (const frameworkId of testFrameworkIds) {
        if (userMatch.frameworkIds.includes(frameworkId)) {
          const framework = skillTest.frameworks.find(
            (f: any) => f.id === frameworkId,
          );
          if (framework) {
            matchedFrameworks.push(framework.name);
            matchScore += 3; // Higher score for framework matches
          }
        }
      }

      // Check tag matches
      for (const tagId of testTagIds) {
        if (userMatch.tagIds.includes(tagId)) {
          const tag = skillTest.tags.find((t: any) => t.id === tagId);
          if (tag) {
            matchedTags.push(tag.name);
            matchScore += 1; // Lower score for tag matches
          }
        }
      }

      // If there are any matches, add to matched tests
      if (matchScore > 0) {
        matchedTests.push({
          skillTest,
          matchScore,
          matchedFrameworks,
          matchedTags,
        });
      }
    }

    // Sort by match score (highest first)
    return matchedTests.sort((a, b) => b.matchScore - a.matchScore);
  }

  public async sendNotificationsToUsers(eligibleUsers: EligibleUser[]) {
    for (const { user, matchedSkillTests } of eligibleUsers) {
      await this.sendSkillTestNotification(user, matchedSkillTests);
    }
  }

  private async sendSkillTestNotification(
    user: any,
    matchedSkillTests: MatchedSkillTest[],
  ) {
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        try {
          const { notificationRepository } =
            this.transactionalRepositories(entityManager);

          const notification = await this.createNotificationRecord(
            notificationRepository,
            user,
            matchedSkillTests,
          );

          const emailTemplate = this.buildEmailTemplate(
            user,
            notification,
            matchedSkillTests,
          );
          await this.sendgridService.send(emailTemplate as MailDataRequired);

          console.log(
            `Email sent to ${user.username} with subject: ${notification.payload.subject}`,
          );
        } catch (err) {
          console.error(
            `Failed to send email to ${user.username}: ${err.message}`,
          );
        }
      },
    );
  }

  private async createNotificationRecord(
    notificationRepository: any,
    user: any,
    matchedSkillTests: MatchedSkillTest[],
  ) {
    const message = this.buildNotificationMessage(user, matchedSkillTests);

    return notificationRepository.save({
      user,
      types: NOTIFICATION_CONFIG.TYPES,
      name: NOTIFICATION_CONFIG.NAME,
      payload: {
        subject: NOTIFICATION_CONFIG.SUBJECT,
        message,
      },
    });
  }

  private buildNotificationMessage(
    user: any,
    matchedSkillTests: MatchedSkillTest[],
  ): string {
    const testCount = matchedSkillTests.length;
    const skillTestUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/skill-test`;

    return `Hey ${user.username}! We found ${testCount} new skill test${testCount > 1 ? 's' : ''} that match your profile! <a href="${skillTestUrl}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Check them out and test your skills now!</a>`;
  }

  private buildSkillTestsListTemplate(
    matchedSkillTests: MatchedSkillTest[],
  ): string {
    const skillTestCards = matchedSkillTests
      .map((match) => {
        const skillTestUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/skill-test/${match.skillTest.id}`;
        const matchInfo = [];

        if (match.matchedFrameworks.length > 0) {
          matchInfo.push(`Frameworks: ${match.matchedFrameworks.join(', ')}`);
        }
        if (match.matchedTags.length > 0) {
          matchInfo.push(`Tags: ${match.matchedTags.join(', ')}`);
        }

        return `
        <div style="background-color: #f8f9fa; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #6E8F59;">
          <div style="padding: 16px; border-bottom: 1px solid #e9ecef;">
            <h3 style="margin: 0 0 8px 0; color: #333; font-size: 20px; font-weight: 600;">
            <a href="${skillTestUrl}" target="_blank" style="color: #6E8F59; text-decoration: none;">
              ${match.skillTest.title}
            </a>
          </h3>
          </div>
          <div style="margin: 0 0 8px 0; color: #666; font-size: 14px; line-height: 1.4; padding: 0 16px;">
            ${match.skillTest.description}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px; padding: 0 16px;">
            <div style="font-size: 12px; color: #888;">
              <span style="background-color: #e9ecef; padding: 2px 6px; border-radius: 4px; margin-right: 8px;">
                ${match.skillTest.level}
              </span>
              ${matchInfo.join(' • ')}
            </div>
          </div>

          <div style="margin-top: 12px; font-size: 12px; text-align: center; padding: 0 16px;">
                <a href="${skillTestUrl}" target="_blank" style="background-color: #6E8F59; color: white; padding: 8px 16px; border-radius: 4px; text-decoration: none; font-size: 12px; font-weight: 500; display: inline-block;">
              Take Test
            </a>
          </div>

          
        </div>
      `;
      })
      .join('');

    return `<div style="max-width: 600px; margin: 0 auto;">${skillTestCards}</div>`;
  }

  private buildEmailTemplate(
    user: any,
    notification: any,
    matchedSkillTests: MatchedSkillTest[],
  ): EmailTemplate {
    const skillTestsListTemplate =
      this.buildSkillTestsListTemplate(matchedSkillTests);
    const skillTestsUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/skill-test`;

    return {
      subject: notification.payload.subject,
      to: user.username,
      html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <p style="text-align:center;font-size:24px;font-weight:600;">New Skill Tests Just for You! 🚀</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="New Tests" style="display: block; margin: 0 auto;">
        <p style="text-align:center;margin-bottom:20px;">${notification.payload.message}</p>
        <p style="text-align:center;font-size:18px;font-weight:600;margin-bottom:20px;">Here are the skill tests that match your profile:</p>
        ${skillTestsListTemplate}
        <div style="text-align:center;margin-top:30px;">
          <a href="${skillTestsUrl}" target="_blank">
            <button style="min-width: 200px; padding: 12px 24px; background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer; font-size: 16px;">
              Browse All Skill Tests
            </button>
          </a>
        </div>
        <div style="text-align:center;margin-top:20px;">
          <p style="font-size: 12px; color: #888; margin: 0;">
            Test your skills and showcase your expertise to potential employers!
          </p>
        </div>
      `,
    };
  }

  private destroyScheduledTasks() {
    for (const scheduler of this.schedulers) {
      scheduler.cancel();
    }
    this.schedulers = [];
    console.log('All task schedulers destroyed');
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      notificationRepository:
        this.notificationRepository.transactional(entityManager),
    };
  }
}
