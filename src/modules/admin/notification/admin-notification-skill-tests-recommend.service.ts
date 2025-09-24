import { Injectable } from '@nestjs/common';
import { In, IsNull, Not } from 'typeorm';
import {
  SkillTestEntity,
  SkillTestRepository,
} from 'src/entities/skill-test/skill-test.entity';
import { ResendService } from 'src/services/resend.service';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { AgencyHiringService } from 'src/modules/agency/hiring/agency-hiring.service';
import { OrganizationEntity } from 'src/entities/organization/organization.entity';

interface EligibleUser {
  developer: DeveloperEntity;
  matchedSkillTests: SkillTestEntity[];
}

@Injectable()
export class AdminNotificationSkillTestsRecommendService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly agencyHiringService: AgencyHiringService,
    private readonly skillTestRepository: SkillTestRepository,
    private readonly resendService: ResendService,
  ) {}

  async send(now: Date) {
    console.log(`Skill tests notification task triggered at ${now}`);
    try {
      const eligibleUsers = await this.getEligibleUsers();

      if (eligibleUsers.length === 0) {
        console.log('No eligible users found for new skill tests notification');
        return;
      }

      console.log(
        `Found ${eligibleUsers.length} developers who match the new skill tests`,
      );

      await this.sendNotification(eligibleUsers);
    } catch (error) {
      console.error('Error in new skill tests notification task:', error);
    }
  }

  private async getEligibleUsers(): Promise<EligibleUser[]> {
    const developers = await this.developerRepository.find({
      where: {
        profile: { id: Not(IsNull()) },
      },
      relations: {
        organizations: true,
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
      let matchedSkillTests: SkillTestEntity[] = [];
      if (developer.organizations && developer.organizations.length > 0) {
        for (const organization of developer.organizations) {
          const skillTests = await this.getMatchSkillTests({
            ...developer,
            organization,
          });

          matchedSkillTests = [...matchedSkillTests, ...skillTests];
        }
      } else {
        matchedSkillTests = await this.getMatchSkillTests(developer);
      }

      if (!matchedSkillTests || matchedSkillTests.length === 0) continue;

      eligibleUsers.push({
        developer,
        matchedSkillTests,
      });
    }

    return eligibleUsers;
  }

  private async getMatchSkillTests(
    developer: DeveloperEntity & {
      organization?: OrganizationEntity | undefined;
    },
  ): Promise<SkillTestEntity[]> {
    const frameworks = await this.agencyHiringService.getAllDeveloperFrameworks(
      [developer],
    );

    if (frameworks.length === 0) {
      return [];
    }

    const skillTests = await this.skillTestRepository.find({
      where: [
        {
          published: true,
          frameworks: { id: In(frameworks.map((f) => f.id)) },
        },
        {
          published: true,
          tags: { id: In(frameworks.map((f) => f.id)) },
        },
      ],
      relations: {
        frameworks: true,
        tags: true,
      },
      order: {
        updated_at: {
          direction: 'DESC',
          nulls: 'LAST',
        },
        created_at: 'DESC',
      },
      take: 5,
    });

    return skillTests;
  }

  private async sendNotification(eligibleUsers: EligibleUser[]) {
    for (const { developer, matchedSkillTests } of eligibleUsers) {
      await this.notification(developer, matchedSkillTests);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  private async notification(
    developer: DeveloperEntity,
    matchedSkillTests: SkillTestEntity[],
  ) {
    const testCount = matchedSkillTests.length;
    const skillTestsListTemplate =
      this.buildSkillTestsListTemplate(matchedSkillTests);
    const skillTestUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/skill-test`;

    const emailTemplate = {
      subject: 'New Skill Tests Recommendation! 🚀',
      to: developer.user.username,
      html: {
        header: 'Boost Your Skills! 🚀',
        body: `
          <p style="text-align:center;margin-bottom:20px;">Hey ${developer.user.username}! We found ${testCount} new skill test${testCount > 1 ? 's' : ''} that match your profile! <a href="${skillTestUrl}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Check them out and test your skills now!</a></p>
          <p style="text-align:center;font-size:18px;font-weight:600;margin-bottom:20px;">Here are the skill tests that match your profile:</p>
          ${skillTestsListTemplate}
          <div style="text-align:center;margin-top:30px;">
            <a href="${skillTestUrl}" target="_blank">
              <button style="min-width: 200px; padding: 12px 24px; background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer; font-size: 16px;">
                Browse All Skill Tests
              </button>
            </a>
          </div>
          <div style="text-align:center;margin-top:20px;">
            <p style="font-size: 12px; color: #888; margin: 0;">
              Test your skills and showcase your expertise to potential employers!
            </p>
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

  private buildSkillTestsListTemplate(
    matchedSkillTests: SkillTestEntity[],
  ): string {
    const skillTestCards = matchedSkillTests
      .map((match) => {
        const skillTestUrl = `${process.env.APP_FRONTEND_DEVELOPER_URI}/skill-test/${match.id}`;
        const matchInfo = [];

        if (match.frameworks.length > 0) {
          matchInfo.push(
            `Frameworks: ${match.frameworks.map((f) => f.name).join(', ')}`,
          );
        }
        if (match.tags.length > 0) {
          matchInfo.push(`Tags: ${match.tags.map((t) => t.name).join(', ')}`);
        }

        return `
        <div style="background-color: #f8f9fa; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #6E8F59;">
          <div style="padding: 16px; border-bottom: 1px solid #e9ecef;">
            <h3 style="margin: 0 0 8px 0; color: #333; font-size: 20px; font-weight: 600;">
            <a href="${skillTestUrl}" target="_blank" style="color: #6E8F59; text-decoration: none;">
              ${match.title}
            </a>
          </h3>
          </div>
          <div style="margin: 0 0 8px 0; color: #666; font-size: 14px; line-height: 1.4; padding: 0 16px;">
            ${match.description}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px; padding: 0 16px;">
            <div style="font-size: 12px; color: #888;">
              <span style="background-color: #e9ecef; padding: 2px 6px; border-radius: 4px; margin-right: 8px;">
                ${match.level}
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
}
