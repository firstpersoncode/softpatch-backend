import {
  Controller,
  Post,
  Body,
  Res,
  Get,
  Delete,
  Req,
  UseGuards,
} from '@nestjs/common';
import { TokenDto, UserDto } from './user.dtos';
import { UserService } from './user.service';
import { Response, Request } from 'express';
import { MessageDto } from 'src/dtos/response.dtos';
import { ProtectedGuard } from 'src/guards/protected.guard';

@Controller('api/user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenDto> {
    const token = await this.userService.signUp(body, res);
    return { token };
  }

  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TokenDto> {
    const token = await this.userService.signIn(body, res);
    return { token };
  }

  @Get('signout')
  async signOut(
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    res.clearCookie('session');
    return { message: 'Logged out successfully' };
  }

  @Delete('deactivate-user')
  @UseGuards(ProtectedGuard)
  async deactivateUser(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.userService.deactivateUser(req, res);
    return { message: 'Close account successfully' };
  }
}
