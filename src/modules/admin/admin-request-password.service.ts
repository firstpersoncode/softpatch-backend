import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import {
  OTPDto,
  TokenDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { generateOTP } from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { add, isAfter } from 'date-fns';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AuthEntity, AuthRepository } from 'src/entities/auth.entity';
import { ResendEmailData, ResendService } from 'src/services/resend.service';

@Injectable()
export class AdminRequestPasswordService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly resendService: ResendService,
    private readonly jwtService: JWTService,
  ) {}

  async requestPassword(body: UserEmailDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'admin' },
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
        const sessionRepository = entityManager.getRepository(SessionEntity);
        const authRepository = entityManager.getRepository(AuthEntity);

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
          html: {
            header: 'Here’s your verification code to reset your password.',
            body: `<p style="text-align: center; font-size: 32px; font-weight: 600;">${otp.join(
              '',
            )}</p>`,
            banner: 'request_password.png',
          },
        };

        try {
          await this.resendService.send(emailTemplate as ResendEmailData);
        } catch (err) {
          console.error(err.message);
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
      user: UserEntity<AdminEntity>;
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
      user: UserEntity<AdminEntity>;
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
        const userRepository = entityManager.getRepository(UserEntity);
        const sessionRepository = entityManager.getRepository(SessionEntity);

        await userRepository.save({
          id: user.id,
          password: encryptedPassword,
        });

        await sessionRepository.delete({ id: session.id });
      },
    );
  }
}
