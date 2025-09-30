import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as schedule from 'node-schedule';
import { AdminNotificationAgencyInvitationReminderService } from '../admin/notification/admin-notification-agency-invitation-reminder.service';
import { AdminNotificationProfileCompletionService } from '../admin/notification/admin-notification-profile-completion.service';
import { AdminNotificationSkillTestsRecommendService } from '../admin/notification/admin-notification-skill-tests-recommend.service';

@Injectable()
export class SchedulerService implements OnModuleInit, OnModuleDestroy {
  private schedulers: schedule.Job[] = [];

  constructor(
    private readonly adminNotificationAgencyInvitationReminder: AdminNotificationAgencyInvitationReminderService,
    private readonly adminNotificationProfileCompletionService: AdminNotificationProfileCompletionService,
    private readonly adminNotificationSkillTestsRecommendService: AdminNotificationSkillTestsRecommendService,
  ) {}

  onModuleInit() {
    this.initScheduledTasks();
  }

  onModuleDestroy() {
    this.destroyScheduledTasks();
  }

  private initScheduledTasks() {
    const profileReminderScheduler = schedule.scheduleJob(
      '0 12 * * 0-3-6',
      (now: Date) => this.adminNotificationProfileCompletionService.send(now),
    );
    this.schedulers.push(profileReminderScheduler);
    console.log(
      'Profile completion reminder task scheduler initialized to run every week on sunday, wednesday, and saturday at 12:00 PM',
    );

    const skillTestRecommendation = schedule.scheduleJob(
      '0 17 * * 1',
      (now: Date) => this.adminNotificationSkillTestsRecommendService.send(now),
    );
    this.schedulers.push(skillTestRecommendation);
    console.log(
      'Skill tests recommendation task scheduler initialized to run every monday at 5:00 PM',
    );

    const agencyInvitationReminder = schedule.scheduleJob(
      '0 13 * * *',
      (now: Date) => this.adminNotificationAgencyInvitationReminder.send(now),
    );
    this.schedulers.push(agencyInvitationReminder);
    console.log(
      'Agency invitation reminder task scheduler initialized to run daily at 1:00 PM',
    );
  }

  private destroyScheduledTasks() {
    if (this.schedulers.length === 0) return;

    for (const scheduler of this.schedulers) {
      scheduler.cancel();
    }
    this.schedulers = [];
    console.log('All task schedulers destroyed');
  }
}
