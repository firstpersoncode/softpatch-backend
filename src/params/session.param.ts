import {
  createParamDecorator,
  ExecutionContext,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { AdminEntity, AdminRepository } from 'src/entities/admin/admin.entity';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import {
  ClientEntity,
  ClientRepository,
} from 'src/entities/client/client.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { JWTService } from 'src/services/jwt.service';
import { getCookieName } from 'src/utils/helper';

@Injectable()
class ParseSessionPipe implements PipeTransform {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly adminRepository: AdminRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly clientRepository: ClientRepository,
    private readonly jwtService: JWTService,
  ) {}

  async transform(token: any): Promise<
    SessionEntity & {
      user: UserEntity<
        AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity
      >;
    }
  > {
    if (!token) return null;
    const decodedSession = this.jwtService.decodeToken<{ id: number }>(token);
    const session = decodedSession?.payload;
    if (!session) return null;
    const savedSession = await this.sessionRepository.findOne({
      where: {
        id: session.id,
        user: {
          active: true,
        },
      },
      relations: {
        user: true,
        auth: true,
      },
      select: {
        id: true,
        created_at: true,
        signed_at: true,
        user: {
          id: true,
          username: true,
          password: true,
          active: true,
          entity_role: true,
          created_at: true,
          registered_at: true,
        },
        auth: {
          id: true,
          code: true,
          state: true,
          created_at: true,
          requested_at: true,
        },
      },
    });
    if (!savedSession) return null;
    const user = savedSession.user;
    if (!user) {
      await this.sessionRepository.delete({ id: savedSession.id });
      return null;
    }

    const role = user.entity_role;
    let entity: AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity;

    if (role === 'admin')
      entity = await this.adminRepository.findOne({
        where: { user: { id: user.id } },
        relations: { profile: true },
      });

    if (role === 'agency')
      entity = await this.agencyRepository.findOne({
        where: { user: { id: user.id } },
        relations: {
          profile: true,
          organization: {
            founder: true,
            tests: true,
          },
          roles: true,
        },
        order: {
          organization: {
            tests: {
              id: 'ASC',
            },
          },
        },
      });

    if (role === 'developer')
      entity = await this.developerRepository.findOne({
        where: { user: { id: user.id } },
        relations: {
          profile: true,
          setting: true,
          employments: {
            job: {
              client: true,
            },
          },
          educations: true,
          certifications: true,
          experiences: { frameworks: true },
          projects: { frameworks: true },
          organizations: { founder: true },
          skills: {
            history: { tags: true, skillTest: { frameworks: true } },
            framework: true,
          },
          schedule_slots: {
            schedule: true,
          },
        },
        order: {
          educations: {
            id: 'ASC',
          },
          certifications: {
            id: 'ASC',
          },
          experiences: {
            id: 'ASC',
          },
          projects: {
            id: 'ASC',
          },
          skills: {
            updated_at: 'DESC',
            history: {
              created_at: 'DESC',
            },
          },
        },
      });

    if (role === 'client')
      entity = await this.clientRepository.findOne({
        where: { user: { id: user.id } },
        relations: {
          profile: true,
          jobs: true,
        },
        order: {
          jobs: {
            id: 'ASC',
          },
        },
      });

    return { ...savedSession, user: { ...user, entity } };
  }
}

const GetSessionToken = createParamDecorator(
  (userRole: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const cookies = request.cookies;
    const token = cookies[getCookieName(userRole)];

    return token;
  },
);

export const Session = (userRole: string) =>
  GetSessionToken(userRole, ParseSessionPipe);
