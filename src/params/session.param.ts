import {
  createParamDecorator,
  ExecutionContext,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { JWTService } from 'src/services/jwt.service';
import { Repository } from 'typeorm';

@Injectable()
class ParseSessionPipe implements PipeTransform {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly jwtService: JWTService,
  ) {}

  async transform(token: any): Promise<
    SessionEntity & {
      user: UserEntity & {
        entity: AdminEntity | AgencyEntity | DeveloperEntity;
      };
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
    let entity: AdminEntity | AgencyEntity | DeveloperEntity;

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
          developers: {
            frameworks: true,
          },
          jobs: true,
          tests: true,
          trainings: true,
        },
        order: {
          developers: {
            id: 'ASC',
          },
          jobs: {
            id: 'ASC',
          },
          tests: {
            id: 'ASC',
          },
          trainings: {
            id: 'ASC',
          },
        },
      });

    if (role === 'developer')
      entity = await this.developerRepository.findOne({
        where: { user: { id: user.id } },
        relations: {
          profile: true,
          educations: true,
          certifications: true,
          experiences: true,
          projects: {
            frameworks: true,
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
        },
      });

    return { ...savedSession, user: { ...user, entity } };
  }
}

const GetSessionToken = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.headers?.['x-token'];
  },
);

export const Session = () => GetSessionToken(null, ParseSessionPipe);
