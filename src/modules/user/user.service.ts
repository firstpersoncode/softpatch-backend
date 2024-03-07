import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDto, UserNameRoleDto } from './user.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { createToken, decodeToken } from 'src/utils/jwt';
import { Request, Response } from 'express';
import { AVAILABLE_ROLES } from 'src/utils/const';
import { UserEntity } from 'src/modules/user/user.entity';
import { validateEmail, validatePassword } from 'src/utils/helper';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async signUp(body: UserDto, res: Response): Promise<string> {
    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new ForbiddenException('Invalid role.');
    if (
      !body.username ||
      body.username.length < 6 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');
    if (
      !body.password ||
      body.password.length < 6 ||
      !validatePassword(body.password)
    )
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.getUserByNameAndRole({
      username: body.username,
      role: body.role,
    });

    if (currUser)
      if (currUser.active) throw new ForbiddenException('User already exists.');
      else throw new ForbiddenException('Account is closed');

    try {
      const newUser = await this.createUser(body);

      const token = createToken({
        payload: {
          id: newUser.id,
          role: newUser.role,
          type: 'signup',
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return token;
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async signIn(body: UserDto, res: Response): Promise<string> {
    if (!body.username || !validateEmail(body.username))
      throw new ForbiddenException('Invalid email.');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.getUserByNameAndRole({
      username: body.username,
      role: body.role,
    });

    if (!currUser) throw new NotFoundException('User not found.');

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword) throw new ForbiddenException('Invalid password.');
    else if (!currUser.active)
      throw new ForbiddenException('Account is closed');

    const token = createToken({
      payload: {
        id: currUser.id,
        role: currUser.role,
        type: 'signin',
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    return token;
  }

  async getUser(req: Request): Promise<UserEntity & { type: string }> {
    const token = req.cookies.session;
    const decodedToken = decodeToken(token);

    const user = await this.userRepository.findOne({
      where: { id: decodedToken.payload.id },
      select: {
        id: true,
        username: true,
        role: true,
        active: true,
      },
    });

    if (!user?.active) {
      throw new ForbiddenException('Account is closed');
    }

    return { ...user, type: decodedToken.payload.type };
  }

  async getUserByNameAndRole(user: UserNameRoleDto): Promise<UserEntity> {
    return this.userRepository.findOne({
      where: { username: user.username, role: user.role },
    });
  }

  async createUser(user: UserDto): Promise<UserEntity> {
    const encryptedPassword = await encodePassword(user.password);

    return this.userRepository.save({
      username: user.username,
      password: encryptedPassword,
      role: user.role,
      active: true,
    });
  }

  async deactivateUser(req: Request, res: Response): Promise<void> {
    const token = req.cookies.session;
    const decodedToken = decodeToken(token);
    res.clearCookie('session');
    await this.userRepository.save({
      id: decodedToken.payload.id,
      active: false,
    });
  }
}
