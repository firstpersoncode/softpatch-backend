import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { Request, Response } from 'express';
import { createToken, decodeToken } from 'src/utils/jwt';
import { UserDto, UserEmailDto } from 'src/dtos/auth.dtos';
import { generateOTP, validateEmail, validatePassword } from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
    private readonly sendgridService: SendgridService,
  ) {}

  async signUp(
    body: UserDto,
    res: Response,
  ): Promise<AdminEntity & { type: string }> {
    if (
      !body.username ||
      body.username.length < 6 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.adminRepository.findOne({
      where: { username: body.username },
    });

    if (currUser) throw new ForbiddenException('User already exists.');

    try {
      const newUser = await this.createUser(body);

      const token = createToken({
        payload: {
          id: newUser.id,
          role: 'admin',
          type: 'signup',
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return { ...newUser, type: 'signup' };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async signIn(
    body: UserDto,
    res: Response,
  ): Promise<AdminEntity & { type: string }> {
    if (!body.username || !validateEmail(body.username))
      throw new ForbiddenException('Invalid email.');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.adminRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!currUser) throw new NotFoundException('User not found.');

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword) throw new ForbiddenException('Invalid password.');

    const token = createToken({
      payload: {
        id: currUser.id,
        role: 'admin',
        type: 'signin',
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    delete currUser.password;

    return { ...currUser, type: 'signin' };
  }

  async getUser(req: Request): Promise<AdminEntity & { type: string }> {
    const token = req.cookies.session;
    const decodedToken = decodeToken(token);

    const user = await this.adminRepository.findOne({
      where: { id: decodedToken.payload.id },
      select: {
        id: true,
        username: true,
      },
    });

    return { ...user, type: decodedToken.payload.type };
  }

  async createUser(user: UserDto): Promise<AdminEntity> {
    const encryptedPassword = await encodePassword(user.password);

    return this.adminRepository.save({
      username: user.username,
      password: encryptedPassword,
    });
  }

  async requestPassword(body: UserEmailDto, res: Response): Promise<void> {
    if (
      !body.username ||
      body.username.length < 6 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');

    const user = await this.adminRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    try {
      const otp = generateOTP();
      const emailTemplate: MailDataRequired = {
        from: 'nasser.maronie@ut.services',
        subject: 'Request new password',
        to: user.username,
        html: `
        <p style="text-align:center;font-size:24px;font-weight:600;">Forgot your password?</p>
        <p style="text-align:center;">Here’s your verification code to reset your password.</p>
        <p style="text-align:center;font-size:32px;font-weight:600;">${otp.join(' ')}</p>
        `,
      };

      await this.sendgridService.send(emailTemplate);

      const token = createToken({
        payload: {
          id: user.id,
          role: 'admin',
          type: 'request-password',
          otp,
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
