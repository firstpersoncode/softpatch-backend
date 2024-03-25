import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { decodeToken, TokenOTP } from 'src/utils/jwt';

export const OTP = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    const otp = request.cookies.otp;

    return (secret: string) => {
      const decodedOtp = decodeToken<TokenOTP>(otp, secret);
      return decodedOtp?.payload?.otp;
    };
  },
);
