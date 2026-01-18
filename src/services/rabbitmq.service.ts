import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';

@Injectable()
export class RabbitMQService implements OnModuleInit {
  private readonly logger = new Logger(RabbitMQService.name);
  private conn?: amqp.ChannelModel;
  private channel?: amqp.Channel;

  async onModuleInit() {
    // Automatically connect when NestJS module initializes
    try {
      await this.connect();
      this.logger.log('✅ RabbitMQ initialized on module startup');
    } catch (error) {
      this.logger.error('Failed to initialize RabbitMQ on startup', error);
      // Don't throw - allow app to start even if RabbitMQ is down
    }
  }

  async connect(url?: string) {
    if (this.conn && this.channel) return;
    const connectUrl = url || process.env.RABBITMQ_URL;
    if (!connectUrl) throw new Error('Invalid RabbitMQ URL');
    this.logger.log(`Connecting to RabbitMQ at ${connectUrl}`);
    this.conn = await amqp.connect(connectUrl);
    this.channel = await this.conn.createChannel();
  }

  async getChannel() {
    if (!this.channel) throw new Error('RabbitMQ channel not initialized');
    return this.channel;
  }

  async publish(queue: string, payload: any) {
    const ch = await this.getChannel();
    await ch.assertQueue(queue, { durable: true });
    ch.sendToQueue(queue, Buffer.from(JSON.stringify(payload)), {
      persistent: true,
    });
    this.logger.log(`Published message to queue ${queue}`);
  }

  // Publish message with delay using TTL + Dead Letter Exchange
  async publishWithDelay(targetQueue: string, payload: any, delayMs: number) {
    const ch = await this.getChannel();
    const delayQueue = `${targetQueue}.delay`;

    // Ensure delay queue exists (should be created in worker setup)
    await ch.assertQueue(delayQueue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': targetQueue,
      },
    });

    // Ensure target queue exists
    await ch.assertQueue(targetQueue, { durable: true });

    // Send to delay queue with per-message TTL (allows different delays)
    ch.sendToQueue(delayQueue, Buffer.from(JSON.stringify(payload)), {
      persistent: true,
      expiration: delayMs.toString(), // Per-message TTL
    });

    this.logger.log(
      `Published message to ${delayQueue} -> will arrive at ${targetQueue} in ${delayMs}ms`,
    );
  }

  async getQueueMessageCount(queue: string): Promise<number> {
    const ch = await this.getChannel();
    const queueInfo = await ch.checkQueue(queue);
    return queueInfo.messageCount;
  }

  async deleteQueue(queue: string) {
    const ch = await this.getChannel();
    await ch.deleteQueue(queue);
    this.logger.log(`Deleted queue ${queue}`);
  }

  async close() {
    if (this.channel) {
      await this.channel.close();
      this.logger.log('RabbitMQ channel closed');
    }
    if (this.conn) {
      await this.conn.close();
      this.logger.log('RabbitMQ connection closed');
    }
  }
}
