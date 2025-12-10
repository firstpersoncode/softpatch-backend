import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JWTService } from 'src/services/jwt.service';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { MoreThan } from 'typeorm';
import { TokenEntity } from 'src/entities/token.entity';
import axios from 'axios';
import { UserEntity } from 'src/entities/user.entity';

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
  //   private readonly sdk = new Octokit({
  //     auth: process.env.GITHUB_ACCESS_TOKEN,
  //   });
  private readonly org = 'Softpatch-Org';
  private readonly masterTemplate = 'assessment-template';

  constructor(
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  async initiateAuth(authState: AuthStateDto) {
    const qs = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.oauthCallbackUrl,
      scope: 'read:user',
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

  async createAssessmentTemplate(
    tokens: {
      username: string;
      access_token: string;
    },
    assessmentUid: string,
  ) {
    const templateRepoName = `assessment-${assessmentUid}`;

    const res = await axios.post(
      `https://api.github.com/repos/${this.org}/${this.masterTemplate}/generate`,
      {
        owner: this.org,
        name: templateRepoName,
        private: true,
        include_all_branches: false,
        // is_template: true,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.baptiste-preview+json',
        },
      },
    );

    await axios.patch(
      `https://api.github.com/repos/${this.org}/${templateRepoName}`,
      {
        is_template: true,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.baptiste-preview+json',
        },
      },
    );

    return res.data;
  }

  async deleteAssessmentTemplate(
    tokens: {
      username: string;
      access_token: string;
    },
    assessmentUid: string,
  ) {
    const templateRepoName = `assessment-${assessmentUid}`;

    await axios.delete(
      `https://api.github.com/repos/${this.org}/${templateRepoName}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.v3+json',
        },
      },
    );
  }

  async getUserRepo(entityId: number, assessmentUid: string) {
    try {
      const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;
      const res = await axios.get(
        `https://api.github.com/repos/${this.org}/${userRepoName}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );

      return res.data;
    } catch (err) {
      if (err.response && err.response.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async createUserRepo(entityId: number, assessmentUid: string) {
    const templateRepoName = `assessment-${assessmentUid}`;
    const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;
    const res = await axios.post(
      `https://api.github.com/repos/${this.org}/${templateRepoName}/generate`,
      {
        owner: this.org,
        name: userRepoName,
        private: true,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
          'X-GitHub-Api-Version': '2022-11-28',
          // Accept: 'application/vnd.github.baptiste-preview+json',
        },
      },
    );

    return res.data;
  }

  async archiveUserRepo(entityId: number, assessmentUid: string) {
    try {
      const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;

      await axios.patch(
        `https://api.github.com/repos/${this.org}/${userRepoName}`,
        {
          archived: true,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );
    } catch {
      // Handle error if needed
    }
  }

  async unarchiveUserRepo(entityId: number, assessmentUid: string) {
    try {
      const userRepoName = `assessment-${assessmentUid}-${entityId.toString()}`;

      await axios.patch(
        `https://api.github.com/repos/${this.org}/${userRepoName}`,
        {
          archived: false,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );
    } catch {
      // Handle error if needed
    }
  }

  async addCollaborator(username: string, repoName: string) {
    try {
      await axios.put(
        `https://api.github.com/repos/${this.org}/${repoName}/collaborators/${username}`,
        {
          permission: 'push',
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );

      await this.acceptInvitation(username, repoName);
    } catch {
      // Handle error if needed
    }
  }

  async removeCollaborator(username: string, repoName: string) {
    try {
      await axios.delete(
        `https://api.github.com/repos/${this.org}/${repoName}/collaborators/${username}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
            'X-GitHub-Api-Version': '2022-11-28',
            // Accept: 'application/vnd.github.v3+json',
          },
        },
      );
    } catch {
      // Handle error if needed
    }
  }

  async acceptInvitation(username: string, repoName: string) {
    const invitations = await axios.get(
      `https://api.github.com/repos/${this.org}/${repoName}/invitations`,
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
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
              Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN}`,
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
