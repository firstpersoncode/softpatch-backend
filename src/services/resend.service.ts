import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';

export interface ResendEmailData {
  subject: string;
  to: string | string[];
  html: string;
  from?: string;
  text?: string;
}

@Injectable()
export class ResendService {
  private readonly resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  async send(mail: ResendEmailData): Promise<any> {
    if (!process.env.RESEND_VALID_SENDER) {
      throw new Error('Valid sender not found');
    }

    const message = {
      from: `Softpatch <${process.env.RESEND_VALID_SENDER}>`,
      to: Array.isArray(mail.to) ? mail.to : [mail.to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text || '',
    };

    try {
      const response = await this.resend.emails.send(message);
      if (response.error) {
        throw response.error;
      }
      return response;
    } catch (error) {
      console.error('Resend send error:', error);
      throw error;
    }
  }

  // Optional: Add method for sending to multiple recipients
  async sendToMultiple(
    emails: string[],
    mail: Omit<ResendEmailData, 'to'>,
  ): Promise<any> {
    return this.send({
      ...mail,
      to: emails,
    });
  }
}
