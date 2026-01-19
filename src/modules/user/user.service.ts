import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { JWTService } from 'src/services/jwt.service';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { generateOTP } from 'src/utils/helper';
import { TokenEntity } from 'src/entities/token.entity';
import { encodePassword } from 'src/utils/bcrypt';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { tokenCacheKey } from 'src/utils/cacheKeys';
import { CacheService } from 'src/services/cache.service';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
    private readonly rabbitMqService: RabbitMQService,
    private readonly cacheService: CacheService,
  ) {}

  async requestChangePassword(
    email: string,
  ): Promise<{ token: string; maxAge: number }> {
    if (!email) {
      throw new UnauthorizedException('Invalid email.');
    }

    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Invalid email.');
    }

    const now = new Date();

    const otp = generateOTP();

    let token: string;
    const maxAge = 1 * 60 * 60;

    await this.entityTransactionService.transaction(async (entityManager) => {
      const tokenRepository = entityManager.getRepository(TokenEntity);

      await tokenRepository.delete({
        user: { id: user.id },
        key: 'request-new-password',
      });

      const _token = await tokenRepository.save({
        user,
        key: 'request-new-password',
        state: { otp: otp.join('') },
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );
    });

    try {
      await this.rabbitMqService.connect();
      await this.rabbitMqService.publish('email.send', {
        subject: 'Request new password',
        to: user.email,
        html: {
          header: 'Here’s your verification code to reset your password.',
          body: `<p style="text-align: center; font-size: 32px; font-weight: 600;">${otp.join(
            '',
          )}</p>`,
          banner: 'request_password.png',
        },
      });
    } catch (err) {
      throw new InternalServerErrorException(
        'Failed to send verification code email.',
      );
    }

    return { token, maxAge };
  }

  async requestChangePasswordVerification(
    session: TokenEntity,
    otp: string,
  ): Promise<{ token: string; maxAge: number }> {
    if (!otp) throw new UnauthorizedException('OTP required');
    const now = new Date();
    if (!session?.state?.otp)
      throw new UnauthorizedException('Session expired');
    if (otp !== session.state.otp)
      throw new UnauthorizedException('Invalid OTP');

    let token: string;
    const maxAge = 1 * 60 * 60;

    await this.entityTransactionService.transaction(async (entityManager) => {
      const tokenRepository = entityManager.getRepository(TokenEntity);

      await tokenRepository.delete({
        id: session.id,
      });

      await tokenRepository.delete({
        user: { id: session.user.id },
        key: 'request-new-password-verified',
      });

      const _token = await tokenRepository.save({
        user: session.user,
        key: 'request-new-password-verified',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: session.user.entity_role,
          },
        },
        maxAge,
      );
    });

    return { token, maxAge };
  }

  async changePassword(session: TokenEntity, password: string): Promise<void> {
    // const user = session.user;
    // const newPasswordIsSame = await comparePassword(
    //   password,
    //   user.password || '',
    // );

    // if (newPasswordIsSame)
    //   throw new UnauthorizedException(
    //     'Unable to create new password using old password',
    //   );

    const encryptedPassword = await encodePassword(password);

    await this.entityTransactionService.transaction(async (entityManager) => {
      const tokenRepository = entityManager.getRepository(TokenEntity);

      const userRepository = entityManager.getRepository(UserEntity);

      await tokenRepository.delete({
        id: session.id,
      });

      await userRepository.update(
        { id: session.user.id },
        { password: encryptedPassword },
      );
    });
  }

  // TODO: Add email verification checker

  async emailVerification(
    userSession: TokenEntity,
    session: TokenEntity,
    otp: string,
  ): Promise<void> {
    if (!otp) throw new UnauthorizedException('OTP required');
    if (!session?.state?.otp)
      throw new UnauthorizedException('Session expired');
    if (otp !== session.state.otp)
      throw new UnauthorizedException('Invalid OTP');

    await this.entityTransactionService.transaction(async (entityManager) => {
      const tokenRepository = entityManager.getRepository(TokenEntity);
      const userRepository = entityManager.getRepository(UserEntity);
      await tokenRepository.delete({
        id: session.id,
      });

      await userRepository.update(
        { id: session.user.id },
        { email_verified: true },
      );

      const cacheKey = tokenCacheKey(userSession.id);
      this.cacheService.invalidate(cacheKey);
    });
  }

  async requestEmailVerification(
    email: string,
  ): Promise<{ token: string; maxAge: number }> {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Invalid email.');
    }

    if (user.email_verified) {
      throw new UnauthorizedException('Email already verified.');
    }

    const now = new Date();

    const otp = generateOTP();

    let token: string;
    const maxAge = 60 * 15; // 15 minutes

    await this.entityTransactionService.transaction(async (entityManager) => {
      const tokenRepository = entityManager.getRepository(TokenEntity);

      await tokenRepository.delete({
        user: { id: user.id },
        key: 'email_verification',
      });

      const _token = await tokenRepository.save({
        user: user,
        key: 'email_verification',
        state: { otp: otp.join('') },
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );
    });

    try {
      await this.rabbitMqService.connect();
      await this.rabbitMqService.publish('email.send', {
        subject: 'Verify your email address',
        to: user.email,
        html: {
          header: 'Verify your email address using this OTP.',
          body: `<p style="text-align: center; font-size: 32px; font-weight: 600;">${otp.join(
            '',
          )}</p>`,
          banner: 'request_password.png',
        },
      });
    } catch (err) {
      throw new InternalServerErrorException(
        'Failed to send verification code email.',
      );
    }

    return { token, maxAge };
  }
}
