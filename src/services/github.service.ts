import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JWTService } from 'src/services/jwt.service';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { MoreThan } from 'typeorm';
import { TokenEntity } from 'src/entities/token.entity';
import axios from 'axios';
import { UserEntity } from 'src/entities/user.entity';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';

type GithubUserInfo = {
  id: number;
  email: string;
  name: string;
  login: string;
  url: string;
};

export class AuthStateDto {
  frontendUrl: string;
  sessionId?: number;
}

@Injectable()
export class GithubService {
  private readonly clientId = process.env.GITHUB_CLIENT_ID;
  private readonly clientSecret = process.env.GITHUB_CLIENT_SECRET;
  private readonly oauthCallbackUrl = `${process.env.APP_URI}/api/session/signin/github/callback`;

  constructor(
    private readonly agencyRepository: AgencyRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  async initiateAuth(authState: AuthStateDto) {
    const qs = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.oauthCallbackUrl,
      scope: 'repo,repo:invite,delete_repo,read:user',
      state: JSON.stringify({
        state: this.generateRandomState(),
        ...authState,
      }),
    });
    const oauthUrl = `https://github.com/login/oauth/authorize?${qs.toString()}`;

    return oauthUrl;
  }

  async getAuthToken(code: string, authState: AuthStateDto) {
    try {
      const resAccess = await axios.get(
        'https://github.com/login/oauth/access_token',
        {
          params: {
            client_id: this.clientId,
            client_secret: this.clientSecret,
            code,
            redirect_uri: this.oauthCallbackUrl,
          },
        },
      );

      const tokensString = resAccess.data;
      const tokens = Object.fromEntries(new URLSearchParams(tokensString));

      const resUser = await axios.get('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
      });

      const userInfo = resUser.data;

      // Create or find user and create session
      const { token, maxAge } = await this.saveAccessToken(
        userInfo,
        authState.sessionId,
        tokens.access_token,
      );

      return { token, maxAge };
    } catch (error) {
      throw new UnauthorizedException(
        `Github authentication failed: ${error.message}`,
      );
    }
  }

  private async saveAccessToken(
    userInfo: GithubUserInfo,
    sessionId: number,
    accessToken: string,
  ) {
    const now = new Date();

    return this.entityTransactionService.transaction<{
      token: string;
      maxAge: number;
    }>(async (entityManager) => {
      const tokenRepository = entityManager.getRepository(TokenEntity);
      const userRepository = entityManager.getRepository(UserEntity);

      const sessionToken = await tokenRepository.findOne({
        where: {
          id: sessionId,
          expired_at: MoreThan(new Date()),
          user: {
            active: true,
          },
        },
        relations: { user: true },
      });

      if (!sessionToken) {
        throw new UnauthorizedException('Invalid or expired session token');
      }

      // Check if user already exists
      const user = sessionToken.user;

      if (!user) {
        throw new UnauthorizedException('User not found with given email');
      }

      await userRepository.update(
        { id: user.id },
        {
          github_url: userInfo.url,
          github_username: userInfo.login,
        },
      );

      // if (user.entity_role === 'recruiter') {
      //   const agencyRepository = entityManager.getRepository(AgencyEntity);
      //   const agency = await agencyRepository.findOne({
      //     where: {
      //       members: { recruiter: { user: { id: user.id } }, role: 'owner' },
      //     },
      //     relations: { profile: true },
      //   });
      //   if (agency) {
      //     let teamSlug = agency.github_team_slug;
      //     if (!teamSlug) {
      //       const team = await this.createTeam(
      //         accessToken,
      //         agency.profile.name,
      //       );
      //       teamSlug = team.slug;
      //       await agencyRepository.update(
      //         { id: agency.id },
      //         { github_team_slug: teamSlug },
      //       );
      //       await this.addTeamMember(accessToken, teamSlug, userInfo.login);
      //     }
      //   }
      // }

      const maxAge = 60 * 60 * 24 * 30;
      await tokenRepository.update(
        {
          id: sessionToken.id,
        },
        {
          expired_at: new Date(now.getTime() + maxAge * 1000),
          github_access_token: accessToken,
        },
      );

      const token = this.jwtService.createToken(
        {
          payload: {
            sub: sessionToken.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );

      return { token, maxAge };
    });
  }

  async createAssessmentTemplate(agency: AgencyEntity, assessmentUid: string) {
    if (!agency.github_org_slug) {
      throw new UnauthorizedException(
        'Agency GitHub organization not configured.',
      );
    }

    const { github_access_token } = await this.agencyRepository.findOne({
      where: { id: agency.id },
      select: { github_access_token: true },
    });

    if (!github_access_token) {
      throw new UnauthorizedException(
        'Agency GitHub access token not configured.',
      );
    }

    const templateRepoName = `assessment-${assessmentUid}`;

    const res = await axios.post(
      `https://api.github.com/orgs/${agency.github_org_slug}/repos`,
      {
        owner: agency.github_org_slug,
        name: templateRepoName,
        private: true,
        is_template: true,
        auto_init: true,
      },
      {
        headers: {
          Authorization: `Bearer ${github_access_token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.baptiste-preview+json',
        },
      },
    );

    return res.data;
  }

  async deleteAssessmentTemplate(agency: AgencyEntity, assessmentUid: string) {
    if (!agency.github_org_slug) {
      throw new UnauthorizedException(
        'Agency GitHub organization not configured.',
      );
    }

    const { github_access_token } = await this.agencyRepository.findOne({
      where: { id: agency.id },
      select: { github_access_token: true },
    });

    if (!github_access_token) {
      throw new UnauthorizedException(
        'Agency GitHub access token not configured.',
      );
    }

    const templateRepoName = `assessment-${assessmentUid}`;

    await axios.delete(
      `https://api.github.com/repos/${agency.github_org_slug}/${templateRepoName}`,
      {
        headers: {
          Authorization: `Bearer ${agency.github_access_token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.v3+json',
        },
      },
    );
  }

  async getUserRepo(
    agency: AgencyEntity,
    assessmentUid: string,
    entityId: number,
    username?: string,
  ) {
    if (!agency.github_org_slug) {
      throw new UnauthorizedException(
        'Agency GitHub organization not configured.',
      );
    }

    const { github_access_token } = await this.agencyRepository.findOne({
      where: { id: agency.id },
      select: { github_access_token: true },
    });

    if (!github_access_token) {
      throw new UnauthorizedException(
        'Agency GitHub access token not configured.',
      );
    }

    try {
      const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;
      const res = await axios.get(
        `https://api.github.com/repos/${agency.github_org_slug}/${userRepoName}`,
        {
          headers: {
            Authorization: `Bearer ${github_access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );

      const repository = res.data;

      if (!repository) {
        throw new Error('not found');
      }

      await this.unarchiveUserRepo(
        { ...agency, github_access_token },
        assessmentUid,
        entityId,
        username,
      );

      return repository;
    } catch (err) {
      if (
        err === 'not found' ||
        (err.response && err.response.status === 404)
      ) {
        // return null;
        const repository = await this.createUserRepo(
          { ...agency, github_access_token },
          assessmentUid,
          entityId,
          username,
        );

        return repository;
      }
      throw err;
    }
  }

  private async createUserRepo(
    agency: AgencyEntity,
    assessmentUid: string,
    entityId: number,
    username?: string,
  ) {
    const templateRepoName = `assessment-${assessmentUid}`;
    const userRepoName = `${templateRepoName}-${entityId.toString()}`;
    const res = await axios.post(
      `https://api.github.com/repos/${agency.github_org_slug}/${templateRepoName}/generate`,
      {
        owner: agency.github_org_slug,
        name: userRepoName,
        private: true,
      },
      {
        headers: {
          Authorization: `Bearer ${agency.github_access_token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.baptiste-preview+json',
        },
      },
    );

    if (username) {
      await this.addCollaborator(agency, username, userRepoName);
    }

    return res.data;
  }

  async archiveUserRepo(
    agency: AgencyEntity,
    assessmentUid: string,
    entityId: number,
    username?: string,
  ) {
    if (!agency.github_org_slug) {
      throw new UnauthorizedException(
        'Agency GitHub organization not configured.',
      );
    }

    const { github_access_token } = await this.agencyRepository.findOne({
      where: { id: agency.id },
      select: { github_access_token: true },
    });

    if (!github_access_token) {
      throw new UnauthorizedException(
        'Agency GitHub access token not configured.',
      );
    }

    try {
      const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;

      await axios.patch(
        `https://api.github.com/repos/${agency.github_org_slug}/${userRepoName}`,
        {
          archived: true,
        },
        {
          headers: {
            Authorization: `Bearer ${agency.github_access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );

      if (username) {
        await this.removeCollaborator(
          { ...agency, github_access_token },
          username,
          userRepoName,
        );
      }
    } catch {
      // Handle error if needed
    }
  }

  private async unarchiveUserRepo(
    agency: AgencyEntity,
    assessmentUid: string,
    entityId: number,
    username?: string,
  ) {
    try {
      const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;

      await axios.patch(
        `https://api.github.com/repos/${agency.github_org_slug}/${userRepoName}`,
        {
          archived: false,
        },
        {
          headers: {
            Authorization: `Bearer ${agency.github_access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );

      if (username) {
        await this.addCollaborator(agency, username, userRepoName);
      }
    } catch {
      // Handle error if needed
    }
  }

  private async addCollaborator(
    agency: AgencyEntity,
    username: string,
    repoName: string,
  ) {
    try {
      await axios.put(
        `https://api.github.com/repos/${agency.github_org_slug}/${repoName}/collaborators/${username}`,
        {
          permission: 'push',
        },
        {
          headers: {
            Authorization: `Bearer ${agency.github_access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );

      await this.acceptInvitation(agency, username, repoName);
    } catch {
      // Handle error if needed
    }
  }

  private async removeCollaborator(
    agency: AgencyEntity,
    username: string,
    repoName: string,
  ) {
    try {
      await axios.delete(
        `https://api.github.com/repos/${agency.github_org_slug}/${repoName}/collaborators/${username}`,
        {
          headers: {
            Authorization: `Bearer ${agency.github_access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );
    } catch {
      // Handle error if needed
    }
  }

  private async acceptInvitation(
    agency: AgencyEntity,
    username: string,
    repoName: string,
  ) {
    const invitations = await axios.get(
      `https://api.github.com/repos/${agency.github_org_slug}/${repoName}/invitations`,
      {
        headers: {
          Authorization: `Bearer ${agency.github_access_token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.v3+json',
        },
      },
    );

    if (
      invitations.data &&
      Array.isArray(invitations.data) &&
      invitations.data.length > 0
    ) {
      const invitation = invitations.data.find(
        (inv: any) => inv.invitee.login === username,
      );

      if (invitation)
        await axios.patch(
          `https://api.github.com/user/repository_invitations/${invitation.id}`,
          {},
          {
            headers: {
              Authorization: `Bearer ${agency.github_access_token}`,
              'X-GitHub-Api-Version': '2022-11-28',
              // Accept: 'application/vnd.github.v3+json',
            },
          },
        );
    }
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
