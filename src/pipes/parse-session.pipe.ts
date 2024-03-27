import { Injectable, PipeTransform } from '@nestjs/common';
import { SessionDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class ParseSessionPipe implements PipeTransform {
  constructor(private readonly jwtService: JWTService) {}

  transform(value: any): SessionDto {
    const decodedSession = this.jwtService.decodeToken<SessionDto>(value);
    return decodedSession?.payload;
  }
}
