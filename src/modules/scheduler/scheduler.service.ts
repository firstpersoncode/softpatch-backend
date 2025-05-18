import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as schedule from 'node-schedule';
import { DeveloperRepository } from 'src/entities/developer/developer.entity';
import { NotificationRepository } from 'src/entities/notification.entity';
import { UserRepository } from 'src/entities/user.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { DeveloperProfileService } from 'src/modules/developer/developer-profile.service';
import { MailDataRequired } from '@sendgrid/mail';
import { And, EntityManager, ILike, IsNull, LessThan, Not } from 'typeorm';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  DeveloperSkillEntity,
  DeveloperSkillRepository,
} from 'src/entities/developer/developer_skill.entity';

@Injectable()
export class SchedulerService implements OnModuleInit, OnModuleDestroy {
  private schedulers: schedule.Job[] = [];
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly developerSkillRepository: DeveloperSkillRepository,
    private readonly notificationRepository: NotificationRepository,
    private readonly sendgridService: SendgridService,
    private readonly developerProfileService: DeveloperProfileService,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  onModuleInit() {
    // this.initScheduledTasks();
  }

  onModuleDestroy() {
    this.destroyScheduledTasks();
  }

  private initScheduledTasks() {
    // Schedule a job to run at 10:00 AM every day
    // const dailyScheduler = schedule.scheduleJob('0 10 * * *', () => {
    //   this.logger.log('Task is triggered at 10AM');
    // });

    // this.schedulers.push(dailyScheduler);
    // this.logger.log('Daily task scheduler initialized to run at 10:00 AM');

    const profileReminderScheduler = schedule.scheduleJob(
      // '0 12 */3 * *',
      '0 6 * * *',
      async () => {
        this.logger.log('Profile completion reminder task is triggered');
        await this.profileCompletionReminder();
      },
    );
    this.schedulers.push(profileReminderScheduler);
    this.logger.log(
      'Profile completion reminder task scheduler initialized to run every 3 days at 12:00 PM',
    );

    const obsoleteSkillsReminderScheduler = schedule.scheduleJob(
      // '0 15 */3 * *',
      '0 6 * * *',
      async () => {
        this.logger.log('Obsolete profile skills reminder task is triggered');
        await this.obsoleteProfileSkillsReminder();
      },
    );
    this.schedulers.push(obsoleteSkillsReminderScheduler);
    this.logger.log(
      'Obsolete profile skills reminder task scheduler initialized to run every 3 days at 12:00 PM',
    );
  }

  async profileCompletionReminder() {
    this.logger.log('Profile completion reminder task is triggered');

    // const maxLastLogin = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    const users = await this.userRepository.find({
      where: {
        entity_role: 'developer',
        // last_login_at: And(Not(IsNull()), LessThan(maxLastLogin)),
      },
    });

    const eligibleUsers = [];

    for (const user of users) {
      const notificationCount = await this.notificationRepository.count({
        where: {
          user: { id: user.id },
          name: 'PROFILE_COMPLETION_REMINDER',
          types: ILike('%EMAIL%'),
        },
      });

      if (notificationCount > 3) continue;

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

      if (!developer) continue;

      const { total } =
        this.developerProfileService.calculateProfileCompletion(developer);

      if (total >= 100) continue;

      eligibleUsers.push({ user, developer, profile_completion: total });
    }

    this.logger.log(
      `Found ${eligibleUsers.length} developers who need profile completion reminders`,
    );

    if (eligibleUsers.length === 0) return;

    for (const { user, profile_completion } of eligibleUsers) {
      await this.entityTransactionService.transaction<void>(
        async (entityManager) => {
          try {
            const { notificationRepository } =
              this.transactionalRepositories(entityManager);
            const notification = await notificationRepository.save({
              user,
              types: 'APP,EMAIL',
              name: 'PROFILE_COMPLETION_REMINDER',
              payload: {
                subject: 'Softpatch Profile Completion Reminder',
                message: `Hey there! Your profile is <strong style="font-size:18px;color:#6E8F59;">${profile_completion}%</strong> complete!<br>Developers with complete profiles are <strong>5x more likely</strong> to get matched with top opportunities. <a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(
                  user.username,
                )}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Take a few minutes now to stand out from the crowd.</a>`,
              },
            });

            const emailTemplate = {
              subject: notification.payload.subject,
              to: user.username,
              html: `
                <div style="text-align: left;">
                  <span style="vertical-align: middle;">
                    <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
                  </span>
                  <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
                </div>
                <p style="text-align:center;font-size:24px;font-weight:600;">You're Almost There!</p>
                <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
                <p style="text-align:center;">${notification.payload.message}</p>
                <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(
                  user.username,
                )}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Complete Your Profile Now</button></a></div>
              `,
            };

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
  }

  async obsoleteProfileSkillsReminder() {
    // this.logger.log('Obsolete profile skills reminder task is triggered');
    // // const maxLastLogin = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    // const users = await this.userRepository.find({
    //   where: {
    //     entity_role: 'developer',
    //     // last_login_at: And(Not(IsNull()), LessThan(maxLastLogin)),
    //   },
    // });
    // const now = new Date();
    // const eligibleUsers = [];
    // for (const user of users) {
    //   const notifications = await this.notificationRepository.find({
    //     where: {
    //       user: { id: user.id },
    //       name: 'OBSOLETE_PROFILE_SKILLS_REMINDER',
    //       types: ILike('%EMAIL%'),
    //     },
    //   });
    //   if (notifications.length > 3) continue;
    //   const [lastNotification] = notifications;
    //   if (lastNotification) {
    //     const notificationDate = new Date(lastNotification.created_at);
    //     const diff = Math.abs(now.getTime() - notificationDate.getTime());
    //     const diffDays = Math.ceil(diff / (1000 * 3600 * 24));
    //     if (diffDays < 7) continue;
    //   }
    //   const skills = await this.developerSkillRepository.find({
    //     where: {
    //       developer: { user: { id: user.id } },
    //     },
    //   });
    //   if (skills.length === 0) continue;
    //   const groupByFrameworks: Record<
    //     string,
    //     { framework: FrameworkEntity; skills: DeveloperSkillEntity[] }
    //   > = skills.reduce((acc, skill) => {
    //     const frameworkId = skill.framework.id;
    //     if (!acc[frameworkId]) {
    //       acc[frameworkId] = {
    //         framework: skill.framework,
    //         skills: [],
    //       };
    //     }
    //     acc[frameworkId].skills.push(skill);
    //     return acc;
    //   }, {});
    //   const obsolete = [];
    //   Object.values(groupByFrameworks).forEach((group) => {
    //     const { framework, skills } = group;
    //     const lastUpdated = skills.reduce((latest, skill) => {
    //       const lastTaken = new Date(skill.created_at);
    //       return lastTaken > latest ? lastTaken : latest;
    //     }, new Date(0));
    //     const diff = Math.abs(now.getTime() - lastUpdated.getTime());
    //     const diffDays = Math.ceil(diff / (1000 * 3600 * 24));
    //     const diffYears = Math.ceil(diffDays / 365);
    //     if (diffYears > 1) {
    //       obsolete.push({
    //         framework,
    //         message: this.formatDateToYearsWords(lastUpdated),
    //       });
    //     }
    //   });
    //   if (obsolete.length === 0) continue;
    //   eligibleUsers.push({ user, obsolete_skills: obsolete });
    // }
    // this.logger.log(
    //   `Found ${eligibleUsers.length} developers who need profile completion reminders`,
    // );
    // if (eligibleUsers.length === 0) return;
    // for (const { user, obsolete_skills } of eligibleUsers) {
    //   await this.entityTransactionService.transaction<void>(
    //     async (entityManager) => {
    //       try {
    //         const { notificationRepository } =
    //           this.transactionalRepositories(entityManager);
    //         const notification = await notificationRepository.save({
    //           user,
    //           types: 'EMAIL',
    //           name: 'OBSOLETE_PROFILE_SKILLS_REMINDER',
    //           payload: {
    //             subject: 'Softpatch Obsolete Profile Skills Reminder',
    //             message: `Hey there! We noticed that you have some skills in your profile that are over a year old. <a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(
    //               user.username,
    //             )}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Update your skills now to stay relevant!</a>`,
    //           },
    //         });
    //         const listFrameworksTemplate = `
    //           <ul style="list-style-type: none; padding: 0; margin: 10px auto; max-width: 500px; text-align: left;">
    //             ${obsolete_skills
    //               .map(
    //                 (skill) => `
    //           <li style="background-color: #f5f5f5; border-radius: 6px; padding: 10px 15px; margin-bottom: 8px; display: flex; justify-content: space-between;">
    //             <span style="font-weight: bold; color: #555;">${skill.framework.name}</span>
    //             <span style="color: #999; font-size: 0.9em;">Last updated: ${skill.message}</span>
    //           </li>
    //             `,
    //               )
    //               .join('')}
    //           </ul>
    //         `;
    //         const emailTemplate = {
    //           subject: notification.payload.subject,
    //           to: user.username,
    //           html: `
    //             <div style="text-align: left;">
    //               <span style="vertical-align: middle;">
    //                 <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
    //               </span>
    //               <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
    //             </div>
    //             <p style="text-align:center;font-size:24px;font-weight:600;">Your Skills Are Getting Old!</p>
    //             <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
    //             <p style="text-align:center;margin-bottom:20px;">${notification.payload.message}</p>
    //             <p style="text-align:center;font-size:18px;font-weight:600;margin-bottom:10px;">Don't let your skills get rusty!</p>
    //             ${listFrameworksTemplate}
    //             <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(
    //               user.username,
    //             )}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Update Your Skills Now</button></a></div>
    //           `,
    //         };
    //         await this.sendgridService.send(emailTemplate as MailDataRequired);
    //         console.log(
    //           `Email sent to ${user.username} with subject: ${notification.payload.subject}`,
    //         );
    //       } catch (err) {
    //         console.error(
    //           `Failed to send email to ${user.username}: ${err.message}`,
    //         );
    //       }
    //     },
    //   );
    // }
  }

  formatDateToYearsWords(date: Date): string {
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
    this.logger.log('All task schedulers destroyed');
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      notificationRepository:
        this.notificationRepository.transactional(entityManager),
    };
  }
}
