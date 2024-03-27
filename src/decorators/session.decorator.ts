import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ParseSessionPipe } from 'src/pipes/parse-session.pipe';

const GetSessionToken = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.cookies.session;
  },
);

export const Session = () => GetSessionToken(null, ParseSessionPipe);
