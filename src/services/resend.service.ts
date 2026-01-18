import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';
import { APP_NAME } from 'src/utils/const';
import { sleep } from 'src/worker/libs/utils';

interface HtmlLayout {
  header: string;
  body: string;
  banner?: string;
}

export interface ResendEmailData {
  subject: string;
  to: string | string[];
  cc?: string[];
  bcc?: string[];
  html: HtmlLayout;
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
      from: `${APP_NAME} <${process.env.RESEND_VALID_SENDER}>`,
      to: Array.isArray(mail.to) ? mail.to : [mail.to],
      cc: mail.cc,
      bcc: mail.bcc,
      subject: mail.subject,
      html: this.htmlLayout(mail.html),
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

  async batchSend(mails: ResendEmailData[]): Promise<any> {
    if (!process.env.RESEND_VALID_SENDER) {
      throw new Error('Valid sender not found');
    }

    const batches = [];
    for (let i = 0; i < mails.length; i += 100) {
      batches.push(mails.slice(i, i + 100));
    }

    try {
      for (const batch of batches) {
        const templates = batch.map((m: any) => ({
          from: `${APP_NAME} <${process.env.RESEND_VALID_SENDER}>`,
          to: Array.isArray(m.to) ? m.to : [m.to],
          cc: m.cc,
          bcc: m.bcc,
          subject: m.subject,
          html: this.htmlLayout(m.html),
          text: m.text || '',
        }));

        const response = await this.resend.batch.send(templates);
        if (response.error) {
          throw response.error;
        }

        await sleep(1000); // To avoid rate limiting
      }
    } catch (error) {
      console.error('Resend batch send error:', error);
      throw error;
    }
  }

  async sendToMultiple(
    emails: string[],
    mail: Omit<ResendEmailData, 'to'>,
  ): Promise<any> {
    return this.send({
      ...mail,
      to: emails,
    });
  }

  private htmlLayout(html: HtmlLayout): string {
    const logo = `<div style="text-align: left; margin-bottom: 20px;">
      <span style="vertical-align: middle;">
        <img src="https://${process.env.APP_AWS_S3_NAME}.s3.${process.env.APP_AWS_REGION}.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;height:34px;vertical-align: middle;">
      </span>
      <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
    </div>`;

    const banner = html.banner
      ? `<div style="text-align: center;"><img src="https://${process.env.APP_AWS_S3_NAME}.s3.${process.env.APP_AWS_REGION}.amazonaws.com/notifications/${html.banner}" alt="banner" style="margin: 0 auto; width: 100%; max-width: 600px;"></div>`
      : '';

    const footer = `
      <div style="margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px;">
        <p style="font-size: 12px; color: #999;">This is a system-generated email, please do not reply.</p>
        <p style="font-size: 12px; color: #999;">&copy; ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.</p>
      </div>
    `;

    return `
      ${logo}
      ${html.header ? `<p style="text-align:center;font-size:24px;font-weight:600;">${html.header}</p>` : ''}
      ${banner}
      <div style="margin-top: 20px;">
        ${html.body}
      </div>
      ${footer}
    `;
  }
}
