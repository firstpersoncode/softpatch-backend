import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as schedule from 'node-schedule';
import { DeveloperRepository } from 'src/entities/developer/developer.entity';
import { NotificationRepository } from 'src/entities/notification.entity';
import { UserRepository } from 'src/entities/user.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { DeveloperProfileService } from 'src/modules/developer/developer-profile.service';
import { MailDataRequired } from '@sendgrid/mail';
import { And, EntityManager, ILike, IsNull, LessThan, Not } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { subDays } from 'date-fns';

// Constants
const SCHEDULER_CONFIG = {
  CRON_EXPRESSION: '0 12 * * *', // Daily at 12:00 PM
  MAX_DAYS_SINCE_LOGIN: 3,
  MAX_NOTIFICATION_COUNT: 3,
  COMPLETE_PROFILE_THRESHOLD: 100,

  //   CRON_EXPRESSION: '* * * * *', // Every minute
  //   MAX_DAYS_SINCE_LOGIN: 0,
  //   MAX_NOTIFICATION_COUNT: 99,
  //   COMPLETE_PROFILE_THRESHOLD: 999,
} as const;

const NOTIFICATION_CONFIG = {
  NAME: 'PROFILE_COMPLETION_REMINDER',
  TYPES: 'APP,EMAIL',
  EMAIL_TYPE_FILTER: '%EMAIL%',
} as const;

// Types
interface EligibleUser {
  user: any;
  developer: any;
  profile_completion: number;
}

interface EmailTemplate {
  subject: string;
  to: string;
  html: string;
}

@Injectable()
export class SchedulerProfileCompletionService
  implements OnModuleInit, OnModuleDestroy
{
  private schedulers: schedule.Job[] = [];

  constructor(
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly notificationRepository: NotificationRepository,
    private readonly sendgridService: SendgridService,
    private readonly developerProfileService: DeveloperProfileService,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  onModuleInit() {
    this.initScheduledTasks();
  }

  onModuleDestroy() {
    this.destroyScheduledTasks();
  }

  private initScheduledTasks() {
    const profileReminderScheduler = schedule.scheduleJob(
      SCHEDULER_CONFIG.CRON_EXPRESSION,
      (now: Date) => this.profileCompletionReminder(now),
    );
    this.schedulers.push(profileReminderScheduler);
    console.log(
      'Profile completion reminder task scheduler initialized to run daily at 12:00 PM',
    );
  }

  async profileCompletionReminder(now: Date) {
    console.log(`Profile completion reminder task triggered at ${now}`);

    try {
      const eligibleUsers = await this.getEligibleUsers(now);

      if (eligibleUsers.length === 0) {
        console.log('No eligible users found for profile completion reminder');
        return;
      }

      console.log(
        `Found ${eligibleUsers.length} developers who need profile completion reminders`,
      );

      await this.sendRemindersToUsers(eligibleUsers);
    } catch (error) {
      console.error('Error in profile completion reminder task:', error);
    }
  }

  private async getEligibleUsers(now: Date): Promise<EligibleUser[]> {
    const maxLastLogin = subDays(now, SCHEDULER_CONFIG.MAX_DAYS_SINCE_LOGIN);

    const users = await this.findInactiveDevelopers(maxLastLogin);

    if (!users || users.length === 0) {
      console.log('No developers found for profile completion reminder');
      return [];
    }

    const eligibleUsers: EligibleUser[] = [];

    for (const user of users) {
      const eligibilityResult = await this.isUserEligibleForReminder(user);
      if (!eligibilityResult.eligible) continue;

      // Now TypeScript knows these properties exist
      const { developer, profileCompletion } = eligibilityResult;
      eligibleUsers.push({
        user,
        developer,
        profile_completion: profileCompletion,
      });
    }

    return eligibleUsers;
  }

  private async findInactiveDevelopers(maxLastLogin: Date) {
    return this.userRepository.find({
      where: {
        entity_role: 'developer',
        last_login_at: And(Not(IsNull()), LessThan(maxLastLogin)),
      },
    });
  }

  private async isUserEligibleForReminder(
    user: any,
  ): Promise<
    | { eligible: false }
    | { eligible: true; developer: any; profileCompletion: number }
  > {
    // Check notification count limit
    const notificationCount = await this.notificationRepository.count({
      where: {
        user: { id: user.id },
        name: NOTIFICATION_CONFIG.NAME,
        types: ILike(NOTIFICATION_CONFIG.EMAIL_TYPE_FILTER),
      },
    });

    if (notificationCount > SCHEDULER_CONFIG.MAX_NOTIFICATION_COUNT) {
      return { eligible: false };
    }

    // Get developer profile
    const developer = await this.developerRepository.findOne({
      where: { user: { id: user.id } },
      relations: {
        profile: true,
        educations: true,
        certifications: true,
        experiences: { frameworks: true },
        projects: { frameworks: true },
        skills: true,
      },
    });

    if (!developer) {
      return { eligible: false };
    }

    // Check profile completion
    const { total } =
      this.developerProfileService.calculateProfileCompletion(developer);

    if (total >= SCHEDULER_CONFIG.COMPLETE_PROFILE_THRESHOLD) {
      return { eligible: false };
    }

    return { eligible: true, developer, profileCompletion: total };
  }

  public async sendRemindersToUsers(eligibleUsers: EligibleUser[]) {
    for (const { user, profile_completion } of eligibleUsers) {
      await this.sendReminderNotification(user, profile_completion);
    }
  }

  private async sendReminderNotification(user: any, profileCompletion: number) {
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        try {
          const { notificationRepository } =
            this.transactionalRepositories(entityManager);

          const notification = await this.createNotificationRecord(
            notificationRepository,
            user,
            profileCompletion,
          );

          const emailTemplate = this.buildEmailTemplate(user, notification);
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
    profileCompletion: number,
  ) {
    const message = this.buildNotificationMessage(user, profileCompletion);

    return notificationRepository.save({
      user,
      types: NOTIFICATION_CONFIG.TYPES,
      name: NOTIFICATION_CONFIG.NAME,
      payload: {
        subject: 'Softpatch Profile Completion Reminder',
        message,
      },
    });
  }

  private buildNotificationMessage(
    user: any,
    profileCompletion: number,
  ): string {
    const profileUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(user.username)}`;

    return `Hey there! Your profile is <strong style="font-size:18px;color:#6E8F59;">${profileCompletion}%</strong> complete!<br>Developers with complete profiles are <strong>5x more likely</strong> to get matched with top opportunities. <a href="${profileUrl}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Take a few minutes now to stand out from the crowd.</a>`;
  }

  private buildEmailTemplate(user: any, notification: any): EmailTemplate {
    const profileUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(user.username)}`;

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
        <p style="text-align:center;font-size:24px;font-weight:600;">You're Almost There!</p>
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
        <p style="text-align:center;">${notification.payload.message}</p>
        <div style="text-align:center;margin-top:20px;">
          <a href="${profileUrl}" target="_blank">
            <button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
              Complete Your Profile Now
            </button>
          </a>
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
