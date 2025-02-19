export class MessageDto {
  message: string;
  error?: string;
  statusCode?: number;
  token?: string;
  maxAge?: number;
  data?: any;
}
