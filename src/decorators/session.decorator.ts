import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { decodeToken, Session as JWTSession } from 'src/utils/jwt';

export const Session = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    try {
      const session = request.cookies.session;
      const decodedSession = decodeToken<JWTSession>(session);
      if (!decodedSession.payload) return null;
      return decodedSession.payload;
    } catch (err) {
      console.error(err);
      return null;
    }
  },
);
