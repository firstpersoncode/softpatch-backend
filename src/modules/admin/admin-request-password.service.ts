import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { Response } from 'express';
import {
  OTPDto,
  SessionDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { generateOTP } from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class AdminRequestPasswordService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
    private readonly sendgridService: SendgridService,
    private readonly jwtService: JWTService,
  ) {}

  async requestPassword(
    body: UserEmailDto,
    res: Response,
  ): Promise<AdminEntity & { type: string }> {
    const user = await this.adminRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!user) throw new NotFoundException('Invalid email, please try again.');

    try {
      const otp = generateOTP();
      const emailTemplate = {
        subject: 'Request new password',
        to: user.username,
        html: `
        <div style="text-align: left;">
          <span style="vertical-align: middle;">
            <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
          </span>
          <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
        </div>
        <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/request-password.png" alt="Request Password" style="display: block; margin: 0 auto;">
        <p style="text-align: center;">Here’s your verification code to reset your password.</p>
        <p style="text-align: center; font-size: 32px; font-weight: 600;">${otp.join(' ')}</p>      
          `,
      };

      await this.sendgridService.send(emailTemplate as MailDataRequired);

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );

      const tokenSession = this.jwtService.createToken({
        payload: {
          id: user.id,
          role: 'admin',
          type: 'request-password',
        },
      });

      res.cookie('session', tokenSession, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      const tokenRequestPassword = this.jwtService.createToken(
        {
          payload: {
            otp: otp.join(''),
          },
        },
        60,
        user.password,
      );

      res.cookie('otp', tokenRequestPassword, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 1000,
      });

      delete user.password;
      return { ...user, type: 'request-password' };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async requestPasswordVerification(
    session: SessionDto,
    getOtp: (secret: string) => string,
    res: Response,
    body: OTPDto,
  ): Promise<AdminEntity & { type: string }> {
    if (!body.otp) throw new UnauthorizedException('OTP required');

    if (session.type !== 'request-password')
      throw new UnauthorizedException('Request new password required');

    try {
      const user = await this.adminRepository.findOne({
        where: { id: session.id },
        select: {
          id: true,
          username: true,
          password: true,
        },
      });

      if (!user) throw new NotFoundException('User not found');

      const otp = getOtp(user.password);

      if (!otp) throw new NotFoundException('Code expired');

      if (body.otp !== otp) throw new UnauthorizedException('Invalid OTP');

      const tokenSessionNewPassword = this.jwtService.createToken({
        payload: {
          id: user.id,
          role: 'admin',
          type: 'new-password',
        },
      });

      res.cookie('session', tokenSessionNewPassword, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      delete user.password;
      return { ...user, type: 'new-password' };
    } catch (err) {
      throw new UnauthorizedException('Code expired');
    }
  }

  async updatePassword(
    session: SessionDto,
    res: Response,
    body: UserPasswordDto,
  ): Promise<void> {
    const user = await this.adminRepository.findOne({
      where: { id: session.id },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const newPasswordIsSame = await comparePassword(
      body.password,
      user.password,
    );

    if (newPasswordIsSame)
      throw new ForbiddenException(
        'Unable to create new password using old password',
      );

    try {
      const encryptedPassword = await encodePassword(body.password);
      await this.adminRepository.save({
        id: user.id,
        password: encryptedPassword,
      });
      res.clearCookie('session');
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
