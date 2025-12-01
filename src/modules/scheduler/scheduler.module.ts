// import { Module } from '@nestjs/common';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { UserEntity, UserRepository } from 'src/entities/user.entity';
// import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
// import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
// import { EntityTransactionService } from 'src/services/entity-transaction.service';
// // import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
// import { adminEntities, adminRepositories } from 'src/entities/admin';
// import { agencyEntities, agencyRepositories } from 'src/entities/agency';
// import {
//   developerEntities,
//   developerRepositories,
// } from 'src/entities/developer';
// import { clientEntities, clientRepositories } from 'src/entities/client';
// import {
//   skillTestEntities,
//   skillTestRepositories,
// } from 'src/entities/skill-test';
// import { DeveloperProfileService } from '../developer/developer-profile.service';
// import { ResendService } from 'src/services/resend.service';
// import {
//   organizationEntities,
//   organizationRepositories,
// } from 'src/entities/organization';
// import { JWTService } from 'src/services/jwt.service';
// import { AgencyHiringService } from '../agency/hiring/agency-hiring.service';
// import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
// import { pipelineEntities, pipelineRepositories } from 'src/entities/pipeline';
// import { scheduleEntities, scheduleRepositories } from 'src/entities/schedule';
// import { AdminNotificationAgencyInvitationReminderService } from '../admin/notification/admin-notification-agency-invitation-reminder.service';
// import { AdminNotificationProfileCompletionService } from '../admin/notification/admin-notification-profile-completion.service';
// import { AdminNotificationSkillTestsRecommendService } from '../admin/notification/admin-notification-skill-tests-recommend.service';
// import { SchedulerService } from './scheduler.service';

// const ENTITIES = [
//   UserEntity,
//   SessionEntity,
//   AuthEntity,
//   TokenEntity,
//   ...adminEntities,
//   ...agencyEntities,
//   ...developerEntities,
//   ...clientEntities,
//   ...skillTestEntities,
//   ...organizationEntities,
//   ...pipelineEntities,
//   ...scheduleEntities,
// ];

// const RELATIONAL_ENTITIES = [];

// const REPOSITORIES = [
//   UserRepository,
//   SessionRepository,
//   AuthRepository,
//   TokenRepository,
//   ...adminRepositories,
//   ...agencyRepositories,
//   ...developerRepositories,
//   ...clientRepositories,
//   ...skillTestRepositories,
//   ...organizationRepositories,
//   ...pipelineRepositories,
//   ...scheduleRepositories,
// ];

// const RELATIONAL_REPOSITORIES = [];

// const SERVICES = [
//   AdminNotificationAgencyInvitationReminderService,
//   AdminNotificationProfileCompletionService,
//   AdminNotificationSkillTestsRecommendService,
//   AgencyHiringService,
//   DeveloperProfileService,
//   SchedulerService,
// ];

// const ADD_ONS = [EntityTransactionService, ResendService, JWTService];

// @Module({
//   imports: [TypeOrmModule.forFeature([...ENTITIES, ...RELATIONAL_ENTITIES])],
//   providers: [
//     ...REPOSITORIES,
//     ...RELATIONAL_REPOSITORIES,
//     ...SERVICES,
//     ...ADD_ONS,
//   ],
// })
// export class SchedulerModule {}
