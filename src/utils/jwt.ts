import * as jwt from 'jsonwebtoken';

export function createToken(payload: any): string {
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
  return token;
}

export interface TokenPaylod extends jwt.JwtPayload {
  payload: {
    id: number;
    role: string;
    type: string;
  };
}

export function decodeToken(token: string): TokenPaylod {
  const decoded = jwt.verify(token, process.env.JWT_SECRET) as TokenPaylod;
  return decoded;
}
