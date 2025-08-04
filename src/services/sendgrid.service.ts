// import { Injectable } from '@nestjs/common';
// import * as SendGrid from '@sendgrid/mail';

// @Injectable()
// export class SendgridService {
//   private readonly sdk: SendGrid.MailService = SendGrid;

//   constructor() {
//     this.sdk.setApiKey(process.env.SENDGRID_API_KEY);
//   }

//   async send(mail: SendGrid.MailDataRequired): Promise<any> {
//     if (!process.env.SENDGRID_VALID_SENDER)
//       throw new Error('Valid sender not found');

//     const transport = await this.sdk.send({
//       ...mail,
//       from: process.env.SENDGRID_VALID_SENDER,
//     });

//     return transport;
//   }
// }
