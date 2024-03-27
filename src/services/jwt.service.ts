import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

interface TokenPaylod<TypePayload> {
  payload?: TypePayload;
}

@Injectable()
export class JWTService {
  private readonly jwt: typeof jwt = jwt;
  private readonly defaultSecret: string = process.env.JWT_SECRET;

  createToken(
    payload: any,
    expiresIn: string | number = '1h',
    secret?: string,
  ): string {
    const token = this.jwt.sign(payload, secret || this.defaultSecret, {
      expiresIn,
    });
    return token;
  }

  decodeToken<TypePayload>(
    token: string,
    secret?: string,
  ): TokenPaylod<TypePayload> {
    const decoded = this.jwt.verify(
      token,
      secret || process.env.JWT_SECRET,
    ) as TokenPaylod<TypePayload>;

    return decoded;
  }
}
