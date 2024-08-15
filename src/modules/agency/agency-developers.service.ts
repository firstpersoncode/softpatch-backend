import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { InvitedDeveloperDto } from './agency.dtos';

@Injectable()
export class AgencyDevelopersService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  async getDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: DeveloperEntity['id'],
  ): Promise<DeveloperEntity> {
    const developer = await this.developerRepository.findOne({
      where: { id, agency: { id: session.user.entity.id } },
      relations: {
        user: true,
        profile: true,
        agency: { profile: true },
        certifications: true,
        educations: true,
        experiences: true,
        projects: { frameworks: true },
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
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
    });

    return developer;
  }

  async getDevelopers(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<DeveloperEntity[]> {
    const developers = await this.developerRepository.find({
      where: { agency: { id: session.user.entity.id } },
      relations: { user: true, profile: true },
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
      order: { created_at: 'DESC' },
    });

    return developers.sort(
      (a, b) =>
        new Date(b.created_at).valueOf() - new Date(a.created_at).valueOf(),
    );
  }

  async inviteDeveloper(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    body: InvitedDeveloperDto,
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
    });

    if (user) throw new UnauthorizedException('user already exists');

    const password = generatePassword();
    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, developerRepository } =
          this.transactionalRepositories(entityManager);

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'developer',
        });

        await developerRepository.save({
          user: invitedUser,
          invited_by: session.user.entity,
          agency: session.user.entity,
        });

        const emailTemplate = {
          subject: 'You are invited as a Developer of Softpatch',
          to: invitedUser.username,
          html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
          <a href="https://developers.softpatch.online/signin" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
          `,
        };

        try {
          await this.sendgridService.send(emailTemplate as MailDataRequired);
        } catch (err) {
          throw new InternalServerErrorException(err.message);
        }
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
      developerRepository:
        this.developerRepository.transactional(entityManager),
    };
  }
}
