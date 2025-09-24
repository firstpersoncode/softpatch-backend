import { Injectable } from '@nestjs/common';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { DeveloperProfileService } from 'src/modules/developer/developer-profile.service';
import { ResendService } from 'src/services/resend.service';

// Types
interface EligibleUser {
  developer: DeveloperEntity;
  profile_completion: number;
}

@Injectable()
export class AdminNotificationProfileCompletionService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly resendService: ResendService,
    private readonly developerProfileService: DeveloperProfileService,
  ) {}

  private COMPLETE_PROFILE_THRESHOLD = 75;

  async send(now: Date) {
    console.log(`Profile completion reminder notification triggered at ${now}`);

    try {
      const eligibleUsers = await this.getEligibleUsers();

      if (eligibleUsers.length === 0) {
        console.log('No eligible users found for profile completion reminder');
        return;
      }

      console.log(
        `Found ${eligibleUsers.length} developers who need profile completion reminders`,
      );

      await this.sendNotification(eligibleUsers);
    } catch (error) {
      console.error('Error in profile completion reminder task:', error);
    }
  }

  private async getEligibleUsers(): Promise<EligibleUser[]> {
    // const maxLogin = subDays(now, SCHEDULER_CONFIG.MAX_DAYS_SINCE_LOGIN);

    const developers = await this.developerRepository.find({
      // where: [
      //   {
      //     profile: { id: Not(IsNull()) },
      //   },
      //   {
      //     user: {
      //       last_login_at: And(Not(IsNull()), LessThan(maxLogin)),
      //     },
      //   },
      // ],
      relations: {
        user: true,
        profile: true,
        educations: true,
        certifications: true,
        experiences: { frameworks: true },
        projects: { frameworks: true },
        skills: { framework: true },
      },
    });

    if (!developers || developers.length === 0) {
      console.log('No developers found for profile completion reminder');
      return [];
    }

    const eligibleUsers: EligibleUser[] = [];

    for (const developer of developers) {
      const eligibilityResult = this.isEligible(developer);
      if (!eligibilityResult.eligible) continue;

      // Now TypeScript knows these properties exist
      const { profileCompletion } = eligibilityResult;
      eligibleUsers.push({
        developer,
        profile_completion: profileCompletion,
      });
    }

    return eligibleUsers;
  }

  private isEligible(developer: DeveloperEntity): {
    eligible: boolean;
    profileCompletion?: number;
  } {
    // Check profile completion
    const { total } =
      this.developerProfileService.calculateProfileCompletion(developer);

    if (total >= this.COMPLETE_PROFILE_THRESHOLD) {
      return { eligible: false };
    }

    return { eligible: true, profileCompletion: total };
  }

  private async sendNotification(eligibleUsers: EligibleUser[]) {
    for (const { developer, profile_completion } of eligibleUsers) {
      await this.notification(developer, profile_completion);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  private async notification(
    developer: DeveloperEntity,
    profileCompletion: number,
  ) {
    const profileUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(developer.user.username)}`;

    const emailTemplate = {
      subject: 'Softpatch Profile Completion Reminder',
      to: developer.user.username,
      html: {
        header: "You're Almost There!",
        body: `
        <p style="text-align:center;">Hey there! Your profile is <strong style="font-size:18px;color:#6E8F59;">${profileCompletion}%</strong> complete!<br>Developers with complete profiles are <strong>5x more likely</strong> to get matched with top opportunities. <a href="${profileUrl}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Take a few minutes now to stand out from the crowd.</a>/p>
        <div style="text-align:center;margin-top:20px;">
          <a href="${profileUrl}" target="_blank">
            <button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
              Complete Your Profile Now
            </button>
          </a>
        </div>`,
        // banner: 'profile_completion.png',
      },
    };

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
  }
}
