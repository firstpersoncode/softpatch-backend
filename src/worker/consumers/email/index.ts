import { Channel } from 'amqplib';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { emailSender } from './emailSender';

export async function emailConsumers(rabbit: RabbitMQService, ch: Channel) {
  // Setup email queue
  await ch.assertQueue('email.send', { durable: true });

  console.log('✅ Email queues created');

  // Attach consumer
  await ch.consume('email.send', emailSender(rabbit, ch));
}
