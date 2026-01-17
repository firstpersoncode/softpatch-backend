import { Channel, ConsumeMessage } from 'amqplib';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { ResendEmailData, ResendService } from 'src/services/resend.service';

// interface HtmlLayout {
//   header: string;
//   body: string;
//   banner?: string;
// }

// export interface ResendEmailData {
//   subject: string;
//   to: string | string[];
//   cc?: string[];
//   bcc?: string[];
//   html: HtmlLayout;
//   from?: string;
//   text?: string;
// }

export const emailSender = (rabbit: RabbitMQService, ch: Channel) => {
  return async (msg: ConsumeMessage | null) => {
    if (!msg) {
      console.log('❌ Email sender consumer cancelled');
      return;
    }

    try {
      const data: ResendEmailData = JSON.parse(msg.content.toString());

      console.log(`📧 Processing email to: ${data.to}`);

      // Initialize Resend service
      const resendService = new ResendService();

      // Send the email
      await resendService.send(data);

      console.log(`✅ Email sent successfully to: ${data.to}`);

      // Acknowledge the message
      ch.ack(msg);
    } catch (error) {
      console.error('❌ Error sending email:', error);

      // Check if message has been redelivered
      if (msg.fields.redelivered) {
        console.error('⚠️  Message already redelivered, rejecting permanently');
        // Reject without requeue to prevent infinite loop
        ch.reject(msg, false);
      } else {
        // First failure, requeue for retry
        console.log('🔄 Requeuing message for retry');
        ch.reject(msg, true);
      }
    }
  };
};
