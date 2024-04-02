import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ParseOTPPipe } from 'src/pipes/parse-otp.pipe';

const GetOTPToken = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.cookies.otp;
  },
);

export const OTP = () => GetOTPToken(null, ParseOTPPipe);
