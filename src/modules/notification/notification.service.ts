import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { isProduction } from 'src/utils/helper';

@Injectable()
export class NotificationService implements OnModuleInit, OnModuleDestroy {
  constructor(private readonly rabbitMqService: RabbitMQService) {}

  onModuleInit() {
    if (isProduction()) {
      this.initScheduledNotifications();
    }
    // this.initScheduledNotifications();
  }

  onModuleDestroy() {
    this.destroyScheduledNotifications();
  }

  private async initScheduledNotifications() {
    try {
      await this.rabbitMqService.connect();
      await this.rabbitMqService.publish('profile.checker.init', {
        type: 'init_check',
        message: 'Backend requesting Profile checker schedule initialization',
        timestamp: new Date().toISOString(),
      });
      await this.rabbitMqService.publish('opening.matcher.init', {
        type: 'init_check',
        message: 'Backend requesting Opening matcher schedule initialization',
        timestamp: new Date().toISOString(),
      });

      console.log('✅ Scheduled notifications initialized');
    } catch (err) {
      console.error('Failed to init notifications', err);
    }
  }

  private async destroyScheduledNotifications() {
    await this.rabbitMqService.close();
    console.log('Scheduled notifications destroyed');
  }
}
