export class UserDto {
  username: string;
  password: string;
}

export class UserEmailDto {
  username: string;
}

export class UserPasswordDto {
  password: string;
}

export class OTPDto {
  otp: string;
}

export class SessionDto {
  id: number;
  role: string;
  type: string;
}

export class TokenDto {
  token: string;
  maxAge?: number;
}
