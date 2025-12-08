import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import axios from 'axios';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { TalentProfileEntity } from 'src/entities/talent/talent_profile.entity';
import { RecruiterEntity } from 'src/entities/recruiter/recruiter.entity';
import { RecruiterProfileEntity } from 'src/entities/recruiter/recruiter_profile.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { AgencyMemberEntity } from 'src/entities/agency/agency_member.entity';
import { AgencyProfileEntity } from 'src/entities/agency/agency_profile.entity';
import { CompanyEntity } from 'src/entities/company/company.entity';
import { CompanyProfileEntity } from 'src/entities/company/company_profile.entity';
import { google } from 'googleapis';
import { randomUUID } from 'crypto';
// import { OAuth2Client } from 'google-auth-library/build/src/auth/oauth2client';

type GoogleUserInfo = {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
};

export class AuthStateDto {
  frontendUrl: string;
  entityRole: string;
}

@Injectable()
export class GoogleService {
  private readonly clientId = process.env.GOOGLE_CLIENT_ID;
  private readonly clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  private readonly oauthCallbackUrl = `${process.env.APP_URI}/api/session/signin/google/callback`;
  private oauth2Client = new google.auth.OAuth2(
    this.clientId,
    this.clientSecret,
    this.oauthCallbackUrl,
  );

  constructor(
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  async initiateAuth(authState: AuthStateDto) {
    if (!this.clientId) {
      throw new UnauthorizedException('Google OAuth not configured');
    }

    const state = this.generateRandomState();
    const scopes = [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/calendar.app.created',
      // 'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
    ];

    // const oauthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    // oauthUrl.searchParams.append('client_id', this.clientId);
    // oauthUrl.searchParams.append('redirect_uri', authState.callbackUrl);
    // oauthUrl.searchParams.append('response_type', 'code');
    // oauthUrl.searchParams.append('scope', scopes.join(' '));
    // oauthUrl.searchParams.append(
    //   'state',
    //   JSON.stringify({ state, ...authState }),
    // );
    // oauthUrl.searchParams.append('access_type', 'offline');
    // oauthUrl.searchParams.append('prompt', 'consent');

    // return oauthUrl.toString();

    const oauthUrl = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      response_type: 'code',
      scope: scopes,
      state: JSON.stringify({ state, ...authState }),
      prompt: 'consent',
    });

    return oauthUrl;
  }

  async getAuthToken(code: string, authState: AuthStateDto) {
    try {
      // Exchange authorization code for access token
      // const tokens = await this.exchangeCodeForToken(
      //   code,
      //   this.oauthCallbackUrl,
      // );

      const { tokens } = await this.oauth2Client.getToken(code);
      // this.oauth2Client.setCredentials(tokens);

      // Get user info from Google
      const userInfo = await this.getUserInfo(tokens.access_token);

      if (!userInfo.verified_email) {
        throw new UnauthorizedException('Email not verified with Google');
      }

      // Create or find user and create session
      const { token, maxAge, isNewUser } = await this.createOrSignInUser(
        userInfo,
        authState.entityRole,
        tokens.access_token,
        tokens.refresh_token,
      );

      return { token, maxAge, isNewUser };
    } catch (error) {
      throw new UnauthorizedException(
        `Google authentication failed: ${error.message}`,
      );
    }
  }

  async createCalendar({
    tokens,
    name,
  }: {
    tokens: { access_token: string; refresh_token: string };
    name: string;
  }) {
    if (!tokens || !tokens.access_token || !tokens.refresh_token) {
      throw new Error('Valid OAuth tokens are required to create an event');
    }
    this.oauth2Client.setCredentials(tokens);
    const calendarApi = google.calendar({
      version: 'v3',
      auth: this.oauth2Client,
    });

    return calendarApi.calendars.insert({
      requestBody: {
        summary: name,
      },
    });
  }

  async createCalendarEvent({
    tokens,
    calendarId,
    event: {
      summary,
      description,
      startDate,
      endDate,
      timeZone,
      attendees,
      withConference,
    },
  }: {
    tokens: { access_token: string; refresh_token: string };
    calendarId: string;
    event: {
      summary: string;
      description?: string;
      startDate: Date;
      endDate: Date;
      timeZone: string;
      attendees: { email: string; displayName: string }[];
      withConference: boolean;
    };
  }) {
    if (!calendarId) {
      throw new Error('Calendar ID is required to create an event');
    }
    if (!summary || !startDate || !endDate || !timeZone) {
      throw new Error(
        'Event summary, start date, end date, and time zone are required',
      );
    }
    if (!attendees || attendees.length === 0) {
      throw new Error('At least one attendee email is required');
    }
    if (!tokens || !tokens.access_token || !tokens.refresh_token) {
      throw new Error('Valid OAuth tokens are required to create an event');
    }
    this.oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({
      version: 'v3',
      auth: this.oauth2Client,
    });

    return calendar.events.insert({
      calendarId,
      conferenceDataVersion: 1,
      sendUpdates: 'all',
      requestBody: {
        summary,
        description: description || summary,
        location: withConference ? 'Google Meet' : undefined,
        start: {
          dateTime: new Date(startDate).toISOString(),
          timeZone,
        },
        end: {
          dateTime: new Date(endDate).toISOString(),
          timeZone,
        },
        conferenceData: withConference
          ? {
              createRequest: {
                requestId: randomUUID().toString(),
              },
            }
          : undefined,
        attendees,
        // sendUpdates: 'all',
      },
    });
  }

  async cancelCalendarEvent({
    tokens,
    calendarId,
    eventId,
  }: {
    tokens: { access_token: string; refresh_token: string };
    calendarId: string;
    eventId: string;
  }) {
    if (!calendarId) {
      throw new Error('Calendar ID is required to cancel an event');
    }
    if (!eventId) {
      throw new Error('Event ID is required to cancel an event');
    }
    if (!tokens || !tokens.access_token || !tokens.refresh_token) {
      throw new Error('Valid OAuth tokens are required to cancel an event');
    }
    this.oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({
      version: 'v3',
      auth: this.oauth2Client,
    });

    return calendar.events.delete({
      calendarId,
      eventId,
      sendUpdates: 'all',
    });
  }

  async getCalendarEvent({
    tokens,
    calendarId,
    eventId,
  }: {
    tokens: { access_token: string; refresh_token: string };
    calendarId: string;
    eventId: string;
  }) {
    if (!calendarId) {
      throw new Error('Calendar ID is required to get an event');
    }
    if (!eventId) {
      throw new Error('Event ID is required to get an event');
    }
    if (!tokens || !tokens.access_token || !tokens.refresh_token) {
      throw new Error('Valid OAuth tokens are required to get an event');
    }
    this.oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({
      version: 'v3',
      auth: this.oauth2Client,
    });

    return calendar.events.get({
      calendarId,
      eventId,
    });
  }

  /**
   * Gets user information from Google using access token
   */
  private async getUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    const userInfoUrl = `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${accessToken}`;

    const response = await axios.get(userInfoUrl);
    return response.data;
  }

  /**
   * Creates a new user or signs in existing user
   */
  private async createOrSignInUser(
    userInfo: GoogleUserInfo,
    entityRole: string,
    accessToken: string,
    refreshToken: string,
  ) {
    const now = new Date();

    return this.entityTransactionService.transaction<{
      token: string;
      maxAge: number;
      isNewUser: boolean;
    }>(async (entityManager) => {
      const userRepository = entityManager.getRepository(UserEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);
      const talentRepository = entityManager.getRepository(TalentEntity);
      const talentProfileRepository =
        entityManager.getRepository(TalentProfileEntity);
      const recruiterRepository = entityManager.getRepository(RecruiterEntity);
      const recruiterProfileRepository = entityManager.getRepository(
        RecruiterProfileEntity,
      );

      // Check if user already exists
      const existingUser = await userRepository.findOne({
        where: { email: userInfo.email },
        relations: {
          recruiter: {
            profile: true,
          },
          talent: {
            profile: true,
          },
        },
      });

      let user: UserEntity = existingUser as UserEntity;
      let isNewUser = false;
      if (user) {
        // Update last login time for existing user
        await userRepository.update(
          { id: user.id },
          {
            last_login_at: now,
            ...(user.registered_at ? {} : { registered_at: now }),
          },
        );
        if (!user[user.entity_role].profile?.name) {
          const firstName = userInfo.given_name || '';
          const lastName = userInfo.family_name || '';
          const fullName = userInfo.name || `${firstName} ${lastName}`.trim();

          if (user.entity_role === 'talent') {
            await talentProfileRepository.save({
              name: fullName,
              talent: user.talent,
            });
          } else if (user.entity_role === 'recruiter') {
            await recruiterProfileRepository.save({
              name: fullName,
              recruiter: user.recruiter,
            });
          }
        }
      } else {
        if (!entityRole) {
          throw new UnauthorizedException(
            'Entity role is required for new users',
          );
        }
        // Create new user
        user = await userRepository.save({
          email: userInfo.email,
          entity_role: entityRole,
          registered_at: now,
          last_login_at: now,
        });
        isNewUser = true;

        // Create developer profile
        const firstName = userInfo.given_name || '';
        const lastName = userInfo.family_name || '';
        const fullName = userInfo.name || `${firstName} ${lastName}`.trim();

        if (entityRole === 'talent') {
          const talent = await talentRepository.save({ user });
          await talentProfileRepository.save({
            name: fullName,
            talent,
          });
        } else if (entityRole === 'recruiter') {
          const agencyRepository = entityManager.getRepository(AgencyEntity);
          const agencyProfileRepository =
            entityManager.getRepository(AgencyProfileEntity);
          const agencyMemberRepository =
            entityManager.getRepository(AgencyMemberEntity);
          const companyRepository = entityManager.getRepository(CompanyEntity);
          const companyProfileRepository =
            entityManager.getRepository(CompanyProfileEntity);

          const defaultAgency = await agencyRepository.save({});
          await agencyProfileRepository.save({
            name: fullName
              ? fullName.split(' ')[0] + "'s Agency"
              : userInfo.email.split('@')[0] + "'s Agency",
            agency: defaultAgency,
          });
          const defaultCompany = await companyRepository.save({
            agency: defaultAgency,
          });
          await companyProfileRepository.save({
            name: fullName
              ? fullName.split(' ')[0] + "'s Company"
              : userInfo.email.split('@')[0] + "'s Company",
            company: defaultCompany,
          });

          const recruiter = await recruiterRepository.save({ user });

          await agencyMemberRepository.save({
            agency: defaultAgency,
            recruiter,
            role: 'owner',
          });

          await recruiterProfileRepository.save({
            name: fullName,
            recruiter,
          });
        }
      }

      // in case there are any existing session tokens, delete them
      await tokenRepository.delete({ user: { id: user.id }, key: 'session' });

      const maxAge = 60 * 60 * 24 * 30;

      const _token = await tokenRepository.save({
        user,
        key: 'session',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
        provider: 'google',
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      const token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );

      return { token, maxAge, isNewUser };
    });
  }

  /**
   * Generates a random state parameter for OAuth security
   */
  private generateRandomState(): string {
    return (
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
    );
  }
}
