import { Controller, Get, UseGuards } from '@nestjs/common';

import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { SessionGuard } from 'src/guards/session.guard';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AdminNotificationAgencyInvitationReminderService } from './admin-notification-agency-invitation-reminder.service';
import { AdminNotificationProfileCompletionService } from './admin-notification-profile-completion.service';
import { AdminNotificationSkillTestsRecommendService } from './admin-notification-skill-tests-recommend.service';

@Controller('api/admin/notification')
export class AdminNotificationController {
  constructor(
    private readonly adminNotificationAgencyInvitationReminder: AdminNotificationAgencyInvitationReminderService,
    private readonly adminNotificationProfileCompletionService: AdminNotificationProfileCompletionService,
    private readonly adminNotificationSkillTestsRecommendService: AdminNotificationSkillTestsRecommendService,
  ) {}

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('agency-invitation-reminder')
  async sendAgencyInvitationReminder(): Promise<MessageDto[]> {
    await this.adminNotificationAgencyInvitationReminder.send(new Date());
    return [{ message: 'Agency invitation reminder sent successfully' }];
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('profile-completion-reminder')
  async sendProfileCompletionReminder(): Promise<MessageDto[]> {
    await this.adminNotificationProfileCompletionService.send(new Date());
    return [{ message: 'Profile completion reminder sent successfully' }];
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('skill-tests-recommendation')
  async sendSkillTestsRecommendation(): Promise<MessageDto[]> {
    await this.adminNotificationSkillTestsRecommendService.send(new Date());
    return [{ message: 'Skill tests recommendation sent successfully' }];
  }
}
