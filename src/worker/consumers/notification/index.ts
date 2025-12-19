import { Channel } from 'amqplib';
import { DataSource } from 'typeorm';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { profileChecker, profileCheckerInit } from './profileChecker';
import { openingMatcher, openingMatcherInit } from './openingMatcher';

export async function notificationConsumers(
  rabbit: RabbitMQService,
  ch: Channel,
  dataSource: DataSource,
) {
  // Setup Monday notification queues
  await ch.assertQueue('profile.checker', { durable: true });
  await ch.assertQueue('profile.checker.init', { durable: true });
  await ch.assertQueue('opening.matcher', { durable: true });
  await ch.assertQueue('opening.matcher.init', { durable: true });

  // DELETE OLD DELAY QUEUE if it exists (from previous runs with different config)

  try {
    await ch.deleteQueue('profile.checker.delay');
  } catch (err: any) {
    // Queue doesn't exist, that's fine
    if (err.code !== 404) {
      console.warn('Warning deleting old delay queues:', err.message);
    }
  }

  try {
    await ch.deleteQueue('opening.matcher.delay');
  } catch (err: any) {
    // Queue doesn't exist, that's fine
    if (err.code !== 404) {
      console.warn('Warning deleting old delay queues:', err.message);
    }
  }

  // CREATE THE DELAY QUEUE - this is where messages wait before going to actual queue
  // Use per-message TTL (via expiration) instead of queue TTL
  await ch.assertQueue('profile.checker.delay', {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': 'profile.checker',
    },
  });

  await ch.assertQueue('opening.matcher.delay', {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': 'opening.matcher',
    },
  });

  console.log('✅ Notification queues created');

  await ch.consume('profile.checker.init', profileCheckerInit(rabbit, ch));
  await ch.consume('profile.checker', profileChecker(rabbit, ch, dataSource));
  await ch.consume('opening.matcher.init', openingMatcherInit(rabbit, ch));
  await ch.consume('opening.matcher', openingMatcher(rabbit, ch, dataSource));
}
