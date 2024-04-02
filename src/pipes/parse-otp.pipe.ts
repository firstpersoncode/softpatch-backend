import { Injectable, PipeTransform } from '@nestjs/common';
import { OTPDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class ParseOTPPipe implements PipeTransform {
  constructor(private readonly jwtService: JWTService) {}

  transform(value: any) {
    return (secret: string): string => {
      const decodedOtp = this.jwtService.decodeToken<OTPDto>(value, secret);
      return decodedOtp?.payload?.otp;
    };
  }
}
