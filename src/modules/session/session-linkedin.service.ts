import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import axios from 'axios';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { TalentProfileEntity } from 'src/entities/talent/talent_profile.entity';
import { RecruiterEntity } from 'src/entities/recruiter/recruiter.entity';
import { RecruiterProfileEntity } from 'src/entities/recruiter/recruiter_profile.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { AgencyMemberEntity } from 'src/entities/agency/agency_member.entity';
import { AgencyProfileEntity } from 'src/entities/agency/agency_profile.entity';
import { CompanyEntity } from 'src/entities/company/company.entity';
import { CompanyProfileEntity } from 'src/entities/company/company_profile.entity';

interface LinkedInUserInfo {
  sub: string;
  name: string;
  given_name: string;
  family_name: string;
  picture?: string;
  locale?: string;
  email?: string;
  email_verified?: boolean;
}

@Injectable()
export class SessionLinkedInService {
  private readonly clientId = process.env.LINKEDIN_CLIENT_ID;
  private readonly clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  private readonly redirectUri = `${process.env.APP_URI}/api/session/signin/linkedin/callback`;
  readonly maxAge = 60 * 60 * 24 * 30;

  constructor(
    private readonly tokenRepository: TokenRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  async initiateAuth(authState: {
    frontendUrl: string;
    role: 'talent' | 'recruiter';
  }): Promise<{
    redirectUrl: string;
  }> {
    if (!this.clientId) {
      throw new UnauthorizedException('Google OAuth not configured');
    }

    const state = this.generateRandomState();
    const scope = 'openid email profile';

    const oauthUrl = new URL('https://www.linkedin.com/oauth/v2/authorization');
    oauthUrl.searchParams.append('response_type', 'code');
    oauthUrl.searchParams.append('client_id', this.clientId);
    oauthUrl.searchParams.append('redirect_uri', this.redirectUri);
    oauthUrl.searchParams.append('scope', scope);
    oauthUrl.searchParams.append(
      'state',
      JSON.stringify({ state, ...authState }),
    );

    return {
      redirectUrl: oauthUrl.toString(),
    };
  }

  async handleCallback(
    code: string,
    state: string,
  ): Promise<{ token: string; maxAge: number; redirectUrl: string }> {
    const authState = JSON.parse(state);

    try {
      // Exchange authorization code for access token
      const tokenResponse = await this.exchangeCodeForToken(code);

      const userInfo = await this.getUserInfo(tokenResponse.access_token);

      if (!userInfo.email) {
        throw new UnauthorizedException(
          'Unable to retrieve email from LinkedIn',
        );
      }

      // Create or find user and create session
      const authResult = await this.createOrSignInUser(userInfo, authState);

      // Redirect URL back to frontend with success
      const redirectUrl = `${authState.frontendUrl}#token=${authResult.token}&provider=linkedin&new_user=${authResult.isNewUser ? '1' : '0'}`;

      return {
        redirectUrl,
        ...authResult,
      };
    } catch (error) {
      throw new UnauthorizedException(
        `Google authentication failed: ${error.message}`,
      );
    }
  }

  async validateSession(token: string): Promise<string> {
    const _token = this.jwtService.decodeToken<{
      sub: number;
      role: string;
    }>(token);
    if (!_token?.payload) {
      throw new Error('Invalid session token');
    }
    const session = await this.tokenRepository.findOne({
      where: {
        id: _token.payload.sub,
        user: { active: true, entity_role: _token.payload.role as any },
      },
      relations: { user: true },
    });

    if (!session?.user) {
      throw new Error('User not found for the given session');
    }

    return token;
  }

  /**
   * Exchanges authorization code for access token
   */
  private async exchangeCodeForToken(code: string): Promise<any> {
    const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
    });

    const response = await axios.post(tokenUrl, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    return response.data;
  }

  /**
   * Gets user information from Google using access token
   */
  private async getUserInfo(accessToken: string): Promise<LinkedInUserInfo> {
    const response = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  }

  /**
   * Creates a new user or signs in existing user
   */
  private async createOrSignInUser(
    userInfo: LinkedInUserInfo,
    authState: { frontendUrl: string; role: 'talent' | 'recruiter' },
  ): Promise<{ token: string; maxAge: number; isNewUser: boolean }> {
    const now = new Date();
    const maxAge = this.maxAge;

    return this.entityTransactionService.transaction<{
      token: string;
      maxAge: number;
      isNewUser: boolean;
    }>(async (entityManager) => {
      const userRepository = entityManager.getRepository(UserEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      // Check if user already exists
      const existingUser = await userRepository.findOne({
        where: { email: userInfo.email },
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
      } else {
        // Create new user
        user = await userRepository.save({
          email: userInfo.email,
          entity_role: authState.role as any,
          registered_at: now,
          last_login_at: now,
        });
        isNewUser = true;

        // Create developer profile
        const firstName = userInfo.given_name || '';
        const lastName = userInfo.family_name || '';
        const fullName = userInfo.name || `${firstName} ${lastName}`.trim();

        if (authState.role === 'talent') {
          const talentRepository = entityManager.getRepository(TalentEntity);
          const talent = await talentRepository.save({ user });

          const talentProfileRepository =
            entityManager.getRepository(TalentProfileEntity);

          await talentProfileRepository.save({
            name: fullName,
            talent,
          });
        } else if (authState.role === 'recruiter') {
          const recruiterRepository =
            entityManager.getRepository(RecruiterEntity);
          const agencyRepository = entityManager.getRepository(AgencyEntity);
          const agencyProfileRepository =
            entityManager.getRepository(AgencyProfileEntity);
          const agencyMemberRepository =
            entityManager.getRepository(AgencyMemberEntity);
          const companyRepository = entityManager.getRepository(CompanyEntity);
          const companyProfileRepository =
            entityManager.getRepository(CompanyProfileEntity);
          const recruiterProfileRepository = entityManager.getRepository(
            RecruiterProfileEntity,
          );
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

      const _token = await tokenRepository.save({
        user,
        key: 'session',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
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
