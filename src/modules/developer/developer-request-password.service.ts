import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import {
  OTPDto,
  TokenDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { generateOTP } from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { add, isAfter } from 'date-fns';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AuthRepository } from 'src/repositories/auth.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { SessionRepository } from 'src/repositories/session.repository';

@Injectable()
export class DeveloperRequestPasswordService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
    private readonly jwtService: JWTService,
  ) {}

  async requestPassword(body: UserEmailDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
    });

    if (!currUser)
      throw new UnauthorizedException('Invalid email, please try again.');

    const now = new Date();

    let currSession = await this.sessionRepository.findOne({
      where: { user: { id: currUser.id } },
      relations: { auth: true },
    });

    const otp = generateOTP();

    return this.entityTransactionService.transaction<TokenDto>(
      async (entityManager) => {
        const { sessionRepository, authRepository } =
          this.transactionalRepositories(entityManager);

        if (!currSession) {
          currSession = await sessionRepository.save({
            user: currUser,
            signed_at: now,
          });

          await authRepository.save({
            session: currSession,
            code: otp.join(''),
            state: 'request-password',
            requested_at: now,
          });
        } else {
          await sessionRepository.update(
            { id: currSession.id },
            {
              signed_at: now,
            },
          );

          if (currSession.auth)
            await authRepository.update(
              { id: currSession.auth.id },
              {
                code: otp.join(''),
                state: 'request-password',
                requested_at: now,
              },
            );
          else
            await authRepository.save({
              session: currSession,
              code: otp.join(''),
              state: 'request-password',
              requested_at: now,
            });
        }

        const emailTemplate = {
          subject: 'Request new password',
          to: currUser.username,
          html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/request-password.png" alt="Request Password" style="display: block; margin: 0 auto;">
        <p style="text-align: center;">Here’s your verification code to reset your password.</p>
        <p style="text-align: center; font-size: 32px; font-weight: 600;">${otp.join('')}</p>      
          `,
        };

        try {
          await this.sendgridService.send(emailTemplate as MailDataRequired);
        } catch (err) {
          throw new InternalServerErrorException(err.message);
        }

        const maxAge = 1 * 60 * 60;

        const token = this.jwtService.createToken(
          {
            payload: {
              id: currSession.id,
            },
          },
          maxAge,
        );

        return { token, maxAge };
      },
    );
  }

  async requestPasswordVerification(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    body: OTPDto,
  ): Promise<TokenDto> {
    if (!body.otp) throw new UnauthorizedException('OTP required');
    const auth = session.auth;
    const now = new Date();
    if (
      !auth.code ||
      isAfter(now, add(new Date(auth.requested_at), { minutes: 1 }))
    )
      throw new UnauthorizedException('Code expired');
    if (body.otp !== auth.code) throw new UnauthorizedException('Invalid OTP');

    await this.authRepository.update(
      { id: auth.id },
      {
        code: null,
        state: 'request-password-verified',
        requested_at: now,
      },
    );

    const maxAge = 1 * 60 * 60;

    const token = this.jwtService.createToken(
      {
        payload: {
          id: session.id,
        },
      },
      maxAge,
    );

    return { token, maxAge };
  }

  async updatePassword(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    body: UserPasswordDto,
  ): Promise<void> {
    const user = session.user;

    const newPasswordIsSame = await comparePassword(
      body.password,
      user.password,
    );

    if (newPasswordIsSame)
      throw new UnauthorizedException(
        'Unable to create new password using old password',
      );

    const encryptedPassword = await encodePassword(body.password);

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, sessionRepository } =
          this.transactionalRepositories(entityManager);

        await userRepository.save({
          id: user.id,
          password: encryptedPassword,
        });

        await sessionRepository.delete({ id: session.id });
      },
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
      authRepository: this.authRepository.transactional(entityManager),
    };
  }
}
