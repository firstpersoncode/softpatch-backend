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

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async signUp(body: UserDto, res: Response): Promise<string> {
    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new ForbiddenException('Unallowed role.');
    if (!body.username || body.username.length < 6)
      throw new ForbiddenException(
        'Invalid username format minimum of 6 characters.',
      );
    if (!body.password || body.password.length < 6)
      throw new ForbiddenException(
        'Invalid password format minimum of 6 characters.',
      );

    const currUser = await this.getUserByNameAndRole({
      username: body.username,
      role: body.role,
    });

    if (currUser) throw new ForbiddenException('User already exists.');

    try {
      const newUser = await this.createUser(body);

      const token = createToken({
        payload: {
          id: newUser.id,
          role: newUser.role,
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return token;
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async signIn(body: UserDto, res: Response): Promise<string> {
    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new ForbiddenException('Unallowed role.');
    if (!body.username) throw new ForbiddenException('Username is required.');
    if (!body.password) throw new ForbiddenException('Password is required.');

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

    const token = createToken({
      payload: {
        id: currUser.id,
        role: currUser.role,
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    return token;
  }

  async getUser(req: Request): Promise<UserEntity> {
    const token = req.cookies.session;
    const decodedToken = decodeToken(token);

    return this.userRepository.findOne({
      where: { id: decodedToken.payload.id },
      select: {
        id: true,
        username: true,
        role: true,
      },
    });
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
    });
  }
}
