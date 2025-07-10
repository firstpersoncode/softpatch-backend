import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as schedule from 'node-schedule';
import { NotificationRepository } from 'src/entities/notification.entity';
import { UserRepository } from 'src/entities/user.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { DeveloperSkillRepository } from 'src/entities/developer/developer_skill.entity';
import { subDays } from 'date-fns';

// Constants
const SCHEDULER_CONFIG = {
  CRON_EXPRESSION: '0 13 * * *', // Daily at 1:00 PM
  MAX_DAYS_SINCE_LOGIN: 7,
  MAX_NOTIFICATION_COUNT: 3,
  SKILL_OBSOLETE_DAYS: 365, // 1 year

  // CRON_EXPRESSION: '* * * * *', // Daily at 1:00 PM
  // MAX_DAYS_SINCE_LOGIN: 0,
  // MAX_NOTIFICATION_COUNT: 99,
  // SKILL_OBSOLETE_DAYS: 1, // 1 day
} as const;

const NOTIFICATION_CONFIG = {
  NAME: 'OBSOLETE_PROFILE_SKILLS_REMINDER',
  TYPES: 'APP,EMAIL',
  EMAIL_TYPE_FILTER: '%EMAIL%',
  SUBJECT: 'Softpatch Obsolete Profile Skills Reminder',
} as const;

// Types
interface ObsoleteSkill {
  framework: any;
  message: string;
}

interface EligibleUser {
  user: any;
  obsolete_skills: ObsoleteSkill[];
}

interface EmailTemplate {
  subject: string;
  to: string;
  html: string;
}

interface UserWithObsoleteSkillsData {
  user: any;
  skills: any[];
}

@Injectable()
export class SchedulerObsoleteSkillsService
  implements OnModuleInit, OnModuleDestroy
{
  private schedulers: schedule.Job[] = [];

  constructor(
    private readonly userRepository: UserRepository,
    private readonly developerSkillRepository: DeveloperSkillRepository,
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
    const obsoleteSkillsReminderScheduler = schedule.scheduleJob(
      SCHEDULER_CONFIG.CRON_EXPRESSION,
      (now: Date) => this.obsoleteProfileSkillsReminder(now),
    );
    this.schedulers.push(obsoleteSkillsReminderScheduler);
    console.log(
      'Obsolete profile skills reminder task scheduler initialized to run daily at 1:00 PM',
    );
  }

  async obsoleteProfileSkillsReminder(now: Date) {
    console.log(`Obsolete profile skills reminder task triggered at ${now}`);

    try {
      const eligibleUsers = await this.getEligibleUsers(now);

      if (eligibleUsers.length === 0) {
        console.log('No eligible users found for obsolete skills reminder');
        return;
      }

      console.log(
        `Found ${eligibleUsers.length} developers who need obsolete skills reminders`,
      );

      await this.sendRemindersToUsers(eligibleUsers);
    } catch (error) {
      console.error('Error in obsolete skills reminder task:', error);
    }
  }

  private async getEligibleUsers(now: Date): Promise<EligibleUser[]> {
    const maxLastLogin = subDays(now, SCHEDULER_CONFIG.MAX_DAYS_SINCE_LOGIN);
    const obsoleteDate = subDays(now, SCHEDULER_CONFIG.SKILL_OBSOLETE_DAYS);

    // Optimized: Get all eligible users with their obsolete skills in one efficient query
    // This reduces database queries from 1 + (N × 2) to just 1 query
    const eligibleUsersData = await this.findUsersWithObsoleteSkills(
      maxLastLogin,
      obsoleteDate,
    );

    if (eligibleUsersData.length === 0) {
      console.log('No developers found for obsolete skills reminder');
      return [];
    }

    console.log(
      `Found ${eligibleUsersData.length} users with potential obsolete skills`,
    );

    // Process the results to group skills by user
    const eligibleUsers: EligibleUser[] = [];

    for (const userData of eligibleUsersData) {
      const obsoleteSkills = this.processObsoleteSkillsForUser(userData);

      if (obsoleteSkills.length > 0) {
        eligibleUsers.push({
          user: userData.user,
          obsolete_skills: obsoleteSkills,
        });
      }
    }

    return eligibleUsers;
  }

  private async findUsersWithObsoleteSkills(
    maxLastLogin: Date,
    obsoleteDate: Date,
  ): Promise<UserWithObsoleteSkillsData[]> {
    // Build efficient query to find users with obsolete skills and notification constraints
    const query = `
      SELECT DISTINCT
        u.id as user_id,
        u.username,
        u.email,
        u.last_login_at,
        ds.id as skill_id,
        ds.created_at as skill_created_at,
        ds.updated_at as skill_updated_at,
        f.id as framework_id,
        f.name as framework_name
      FROM users u
      INNER JOIN developers dev ON dev."userId" = u.id
      INNER JOIN developer_skills ds ON ds."developerId" = dev.id
      INNER JOIN frameworks f ON f.id = ds."frameworkId"
      WHERE u.entity_role = 'developer'
        AND u.last_login_at IS NOT NULL
        AND u.last_login_at < $1
        AND (
          CASE 
            WHEN ds.updated_at IS NOT NULL THEN ds.updated_at < $2
            ELSE ds.created_at < $2
          END
        )
        AND (
          SELECT COUNT(*)
          FROM notifications n
          WHERE n."userId" = u.id
            AND n.name = $3
            AND n.types ILIKE $4
        ) <= $5
      ORDER BY u.id, ds.created_at DESC
    `;

    const rawResults = await this.userRepository.query(query, [
      maxLastLogin,
      obsoleteDate,
      NOTIFICATION_CONFIG.NAME,
      NOTIFICATION_CONFIG.EMAIL_TYPE_FILTER,
      SCHEDULER_CONFIG.MAX_NOTIFICATION_COUNT,
    ]);

    if (rawResults.length === 0) {
      return [];
    }

    // Group results by user
    const userMap = new Map<number, UserWithObsoleteSkillsData>();

    for (const row of rawResults) {
      const userId = parseInt(row.user_id);

      if (!userMap.has(userId)) {
        userMap.set(userId, {
          user: {
            id: userId,
            username: row.username,
            email: row.email,
            last_login_at: row.last_login_at,
          },
          skills: [],
        });
      }

      const userData = userMap.get(userId)!;
      userData.skills.push({
        id: row.skill_id,
        created_at: row.skill_created_at,
        updated_at: row.skill_updated_at,
        framework: {
          id: row.framework_id,
          name: row.framework_name,
        },
      });
    }

    return Array.from(userMap.values());
  }

  private processObsoleteSkillsForUser(
    userData: UserWithObsoleteSkillsData,
  ): ObsoleteSkill[] {
    return userData.skills.map((skill) => ({
      framework: skill.framework,
      message: this.formatDateToYearsWords(
        skill.updated_at
          ? new Date(skill.updated_at)
          : new Date(skill.created_at),
      ),
    }));
  }

  public async sendRemindersToUsers(eligibleUsers: EligibleUser[]) {
    for (const { user, obsolete_skills } of eligibleUsers) {
      await this.sendReminderNotification(user, obsolete_skills);
    }
  }

  private async sendReminderNotification(
    user: any,
    obsoleteSkills: ObsoleteSkill[],
  ) {
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        try {
          const { notificationRepository } =
            this.transactionalRepositories(entityManager);

          const notification = await this.createNotificationRecord(
            notificationRepository,
            user,
          );

          const emailTemplate = this.buildEmailTemplate(
            user,
            notification,
            obsoleteSkills,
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
  ) {
    const message = this.buildNotificationMessage(user);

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

  private buildNotificationMessage(user: any): string {
    const profileUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(user.username)}`;

    return `Hey there! We noticed that you have some skills in your profile that are over a year old. <a href="${profileUrl}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Update your skills now to stay relevant!</a>`;
  }

  private buildSkillsListTemplate(obsoleteSkills: ObsoleteSkill[]): string {
    return `
      <ul style="list-style-type: none; padding: 0; margin: 10px auto; max-width: 500px; text-align: left;">
        ${obsoleteSkills
          .map(
            (skill) => `
        <li style="background-color: #f5f5f5; border-radius: 6px; padding: 10px 15px; margin-bottom: 8px; display: flex; justify-content: space-between;">
          <span style="font-weight: bold; color: #555;">${skill.framework.name}</span>
          <span style="color: #999; font-size: 0.9em;">Last updated: ${skill.message}</span>
        </li>
            `,
          )
          .join('')}
      </ul>
    `;
  }

  private buildEmailTemplate(
    user: any,
    notification: any,
    obsoleteSkills: ObsoleteSkill[],
  ): EmailTemplate {
    const profileUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(user.username)}`;
    const skillsListTemplate = this.buildSkillsListTemplate(obsoleteSkills);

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
        <p style="text-align:center;font-size:24px;font-weight:600;">Your Skills Are Getting Old!</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
        <p style="text-align:center;margin-bottom:20px;">${notification.payload.message}</p>
        <p style="text-align:center;font-size:18px;font-weight:600;margin-bottom:10px;">Don't let your skills get rusty!</p>
        ${skillsListTemplate}
        <div style="text-align:center;margin-top:20px;">
          <a href="${profileUrl}" target="_blank">
            <button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
              Update Your Skills Now
            </button>
          </a>
        </div>
      `,
    };
  }

  private formatDateToYearsWords(date: Date): string {
    const now = new Date();
    const diff = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diff / (1000 * 3600 * 24));
    const diffYears = Math.ceil(diffDays / 365);
    return `${diffYears} year${diffYears > 1 ? 's' : ''} ago`;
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
