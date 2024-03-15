import { Injectable } from '@nestjs/common';
import * as SendGrid from '@sendgrid/mail';

@Injectable()
export class SendgridService {
  constructor() {
    SendGrid.setApiKey(process.env.SENDGRID_API_KEY);
  }

  async send(mail: SendGrid.MailDataRequired): Promise<void> {
    try {
      await SendGrid.send(mail);
      console.log(`Email successfully dispatched to ${mail.to as string}`);
    } catch (error) {
      console.error('Error while sending email', error);
      throw error;
    }
  }
}
