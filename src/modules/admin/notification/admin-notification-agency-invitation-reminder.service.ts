import { Injectable } from '@nestjs/common';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { IsNull } from 'typeorm';
import { ResendService } from 'src/services/resend.service';
import { OrganizationEntity } from 'src/entities/organization/organization.entity';
import { JWTService } from 'src/services/jwt.service';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { addDays } from 'date-fns';
import { TokenRepository } from 'src/entities/token.entity';

// Types
interface EligibleUser {
  developer: DeveloperEntity;
  organization: OrganizationEntity;
  token: string;
}

@Injectable()
export class AdminNotificationAgencyInvitationReminderService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly resendService: ResendService,
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JWTService,
  ) {}

  async send(now: Date) {
    console.log(`Agency Invitation reminder notification triggered at ${now}`);

    try {
      const eligibleUsers = await this.getEligibleUsers();

      if (eligibleUsers.length === 0) {
        console.log('No eligible users found for agency invitation reminder');
        return;
      }

      console.log(
        `Found ${eligibleUsers.length} developers who need agency invitation reminders`,
      );

      await this.sendNotification(eligibleUsers);
    } catch (error) {
      console.error('Error in agency invitation reminder task:', error);
    }
  }

  private async getEligibleUsers(): Promise<EligibleUser[]> {
    const developers = await this.developerRepository.find({
      where: {
        user: {
          registered_at: IsNull(),
        },
      },
      relations: {
        user: true,
        organizations: true,
      },
    });

    if (!developers || developers.length === 0) {
      console.log('No developers found for profile completion reminder');
      return [];
    }

    const eligibleUsers: EligibleUser[] = [];

    for (const developer of developers) {
      if (!developer.organizations.length) continue;
      for (const organization of developer.organizations) {
        const eligibilityResult = await this.isEligible(
          developer,
          organization,
        );
        if (!eligibilityResult.eligible) continue;
        const { token } = eligibilityResult;
        eligibleUsers.push({
          developer,
          organization,
          token,
        });
      }
    }

    return eligibleUsers;
  }

  private async isEligible(
    developer: DeveloperEntity,
    organization: OrganizationEntity,
  ): Promise<{
    eligible: boolean;
    token?: string;
  }> {
    const now = new Date();
    let savedToken = await this.tokenRepository.findOne({
      where: {
        user: developer.user,
        key: 'invitation',
        ownerRef: organization.id,
      },
    });

    if (savedToken && savedToken.expired_at < now) {
      await this.tokenRepository.delete({ id: savedToken.id });
      savedToken = null;
    }

    if (!savedToken) {
      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      savedToken = await this.tokenRepository.save({
        user: developer.user,
        key: 'invitation',
        value: encryptedPassword,
        expired_at: addDays(now, 1),
        ownerRef: organization.id,
      });

      const maxAge = 60 * 60 * 24;

      const token = this.jwtService.createToken(
        {
          payload: {
            id: savedToken.id,
            user: developer.user.id,
            organization: organization.id,
            value: password,
          },
        },
        maxAge,
      );

      return { eligible: true, token };
    } else {
      return { eligible: false };
    }
  }

  private async sendNotification(eligibleUsers: EligibleUser[]) {
    for (const { developer, organization, token } of eligibleUsers) {
      await this.notification(developer, organization, token);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  private async notification(
    developer: DeveloperEntity,
    organization: OrganizationEntity,
    token: string,
  ) {
    const emailTemplate = {
      subject: `${organization.name} invited you to be part of their team`,
      to: developer.user.username,
      html: {
        header: `You are invited to be a team member of ${organization.name}!`,
        body: `
        <p style="text-align:center;">Accept the invitation by clicking the button below:</p>
        <p style="text-align:center;">You can set up your new password if you don't have one.</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/invitation?token=${token}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Accept Invitation</button></a></div>
        `,
        banner: 'invitation.png',
      },
    };

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
  }
}
