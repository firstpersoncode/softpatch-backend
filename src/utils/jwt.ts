import * as jwt from 'jsonwebtoken';

export function createToken(payload: any, secret?: string): string {
  const token = jwt.sign(payload, secret || process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return token;
}

export interface TokenSession {
  id: number;
  role: string;
  type: string;
}

export interface TokenOTP {
  otp: string;
}

interface TokenPaylod<TypePayload> {
  payload?: TypePayload;
}

export function decodeToken<TypePayload>(
  token: string,
  secret?: string,
): TokenPaylod<TypePayload> {
  const decoded = jwt.verify(
    token,
    secret || process.env.JWT_SECRET,
  ) as TokenPaylod<TypePayload>;
  return decoded;
}
