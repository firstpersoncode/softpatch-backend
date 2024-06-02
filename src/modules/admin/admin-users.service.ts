import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EntityManager, Not } from 'typeorm';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { InvitedUserDto } from './admin.dtos';
import { AVAILABLE_ROLES } from 'src/utils/const';
import { UserEntity } from 'src/entities/user.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { AgencyRepository } from 'src/repositories/agency/agency.repository';
import { AdminRepository } from 'src/repositories/admin/admin.repository';
import { AuthRepository } from 'src/repositories/auth.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly adminRepository: AdminRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  async getUsers(
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    const admins = await this.adminRepository.find({
      where: { id: Not(session.user.entity.id) },
      relations: { user: true, profile: true },
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
      order: { created_at: 'DESC' },
    });

    const agencies = await this.agencyRepository.find({
      relations: { user: true, profile: true },
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
      order: { created_at: 'DESC' },
    });

    const developers = await this.developerRepository.find({
      relations: { user: true, profile: true },
      select: {
        id: true,
        created_at: true,
        user: { username: true, created_at: true, registered_at: true },
      },
      order: { created_at: 'DESC' },
    });

    return [
      ...admins.map((a) => ({ ...a, role: 'admin' })),
      ...agencies.map((a) => ({ ...a, role: 'agency' })),
      ...developers.map((a) => ({ ...a, role: 'developer' })),
    ].sort(
      (a, b) =>
        new Date(b.created_at).valueOf() - new Date(a.created_at).valueOf(),
    );
  }

  async inviteUser(body: InvitedUserDto): Promise<void> {
    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new UnauthorizedException('Invalid role');

    switch (body.role) {
      case 'admin': {
        await this.inviteAdmin(body);
        break;
      }
      case 'agency': {
        await this.inviteAgency(body);
        break;
      }
      case 'developer': {
        await this.inviteDeveloper(body);
        break;
      }
    }
  }

  async inviteAdmin(body: InvitedUserDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'admin' },
    });

    if (user) throw new UnauthorizedException('user already exists');

    const password = generatePassword();
    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, adminRepository } =
          this.transactionalRepositories(entityManager);

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'admin',
        });

        await adminRepository.save({ user: invitedUser });

        const emailTemplate = {
          subject: 'You are invited as an Admin of Softpatch',
          to: invitedUser.username,
          html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
          <a href="https://admin.softpatch.online/signin" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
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

  async inviteAgency(body: InvitedUserDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'agency' },
    });

    if (user) throw new UnauthorizedException('user already exists');

    const password = generatePassword();
    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, agencyRepository } =
          this.transactionalRepositories(entityManager);

        const invitedUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'agency',
        });

        await agencyRepository.save({ user: invitedUser });

        const emailTemplate = {
          subject: 'You are invited as an Agency of Softpatch',
          to: invitedUser.username,
          html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
          <a href="https://agency.softpatch.online/signin" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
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

  async inviteDeveloper(body: InvitedUserDto): Promise<void> {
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

        await developerRepository.save({ user: invitedUser });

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
      authRepository: this.authRepository.transactional(entityManager),
      adminRepository: this.adminRepository.transactional(entityManager),
      agencyRepository: this.agencyRepository.transactional(entityManager),
      developerRepository:
        this.developerRepository.transactional(entityManager),
    };
  }
}
