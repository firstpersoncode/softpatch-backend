// import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
// import * as schedule from 'node-schedule';
// import { AdminNotificationAgencyInvitationReminderService } from '../admin/notification/admin-notification-agency-invitation-reminder.service';
// import { AdminNotificationProfileCompletionService } from '../admin/notification/admin-notification-profile-completion.service';
// import { AdminNotificationSkillTestsRecommendService } from '../admin/notification/admin-notification-skill-tests-recommend.service';

// @Injectable()
// export class SchedulerService implements OnModuleInit, OnModuleDestroy {
//   private schedulers: schedule.Job[] = [];

//   constructor(
//     private readonly adminNotificationAgencyInvitationReminder: AdminNotificationAgencyInvitationReminderService,
//     private readonly adminNotificationProfileCompletionService: AdminNotificationProfileCompletionService,
//     private readonly adminNotificationSkillTestsRecommendService: AdminNotificationSkillTestsRecommendService,
//   ) {}

//   onModuleInit() {
//     if (['production', 'prod'].includes(process.env.BUILD_ENV)) {
//       this.initScheduledTasks();
//     }
//   }

//   onModuleDestroy() {
//     this.destroyScheduledTasks();
//   }

//   private initScheduledTasks() {
//     const profileReminderScheduler = schedule.scheduleJob(
//       '0 12 * * 1',
//       (now: Date) => {
//         if (this.isBiweeklyWeek(now)) {
//           this.adminNotificationProfileCompletionService.send(now);
//         } else {
//           console.log(
//             'Profile completion reminder skipped this week (biweekly schedule)',
//           );
//         }
//       },
//     );
//     this.schedulers.push(profileReminderScheduler);
//     console.log(
//       'Profile completion reminder task scheduler initialized to run every other Monday at 12:00 PM (biweekly parity check)',
//     );

//     const skillTestRecommendation = schedule.scheduleJob(
//       '0 17 * * 0',
//       (now: Date) => {
//         if (this.isBiweeklyWeek(now, false)) {
//           this.adminNotificationSkillTestsRecommendService.send(now);
//         } else {
//           console.log(
//             'Skill tests recommendation skipped this week (biweekly schedule)',
//           );
//         }
//       },
//     );
//     this.schedulers.push(skillTestRecommendation);
//     console.log(
//       'Skill tests recommendation task scheduler initialized to run every other Sunday at 5:00 PM (biweekly parity check)',
//     );

//     const agencyInvitationReminder = schedule.scheduleJob(
//       '0 13 * * 1',
//       (now: Date) => {
//         if (this.isBiweeklyWeek(now)) {
//           this.adminNotificationAgencyInvitationReminder.send(now);
//         } else {
//           console.log(
//             'Agency invitation reminder skipped this week (biweekly schedule)',
//           );
//         }
//       },
//     );
//     this.schedulers.push(agencyInvitationReminder);
//     console.log(
//       'Agency invitation reminder task scheduler initialized to run every other Monday at 1:00 PM (biweekly parity check)',
//     );
//   }

//   private destroyScheduledTasks() {
//     if (this.schedulers.length === 0) return;

//     for (const scheduler of this.schedulers) {
//       scheduler.cancel();
//     }
//     this.schedulers = [];
//     console.log('All task schedulers destroyed');
//   }

//   // Determine if the provided date falls on an "on" biweekly week.
//   // We use ISO week number parity: return true for odd weeks (or even, choose whichever you prefer).
//   // This approach survives restarts because it derives parity from the calendar week.
//   private isBiweeklyWeek(date: Date, isOdd = true): boolean {
//     // Compute ISO week number
//     const tmp = new Date(
//       Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
//     );
//     // Set to nearest Thursday: current date + 4 - current day number
//     const dayNum = tmp.getUTCDay() || 7;
//     tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
//     const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
//     const weekNo = Math.ceil(
//       ((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
//     );
//     // Return true for odd weeks (biweekly). If you want even weeks, flip the parity.
//     return weekNo % 2 === (isOdd ? 1 : 0);
//   }
// }
