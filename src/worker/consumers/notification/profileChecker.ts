import { Channel } from 'amqplib';
import { UserEntity } from 'src/entities/user.entity';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { ResendService } from 'src/services/resend.service';
import { THEME_PRIMARY_COLOR } from 'src/utils/const';
import { getDelayUntilNextMonday } from 'src/worker/libs/utils';
import { DataSource } from 'typeorm';
import { getProfileScore } from './utils';

let lastScheduledTimestamp: number | null = null;

const scheduleProfileCheckerNotification = async (
  rabbit: RabbitMQService,
  ch: Channel,
  delayMs: number,
) => {
  try {
    const mainQueue = await ch.checkQueue('profile.checker');
    const delayQueue = await ch.checkQueue('profile.checker.delay');

    const totalMessages = mainQueue.messageCount + delayQueue.messageCount;

    if (totalMessages > 0) {
      console.log(
        `📅 Profile checker schedule already exists (${totalMessages} messages in queues)`,
      );
      return;
    }

    // Also check if we recently scheduled (within last hour) to prevent race conditions
    const now = Date.now();
    if (lastScheduledTimestamp && now - lastScheduledTimestamp < 3600000) {
      console.log(
        '⏭️  Already scheduled profile checker notification recently, skipping',
      );
      return;
    }

    // const delayMs = getDelayUntilNextMonday();
    const scheduleDate = new Date(Date.now() + delayMs);

    await rabbit.publishWithDelay(
      'profile.checker',
      {
        type: 'weekly_profile_checker',
        message: 'Automated profile checker notification',
        autoReschedule: true,
        scheduledFor: scheduleDate.toISOString(),
        initiatedBy: 'worker',
      },
      delayMs,
    );

    lastScheduledTimestamp = Date.now();

    console.log('🎯 NEW Profile checker notification scheduled!');
    console.log(`📅 Next Profile checker: ${scheduleDate.toISOString()}`);
    console.log(`⏱️  Delay: ${Math.round(delayMs / 1000 / 60 / 60)} hours`);
  } catch (err) {
    console.error('Failed to schedule Profile checker notification:', err);
  }
};

export const profileCheckerInit =
  (rabbit: RabbitMQService, ch: Channel) => async (msg) => {
    if (!msg) return;
    try {
      const payload = JSON.parse(msg.content.toString());
      console.log(
        '📨 Received Profile checker schedule init check from backend',
      );
      console.log('Timestamp:', payload.timestamp);

      const delayMs = getDelayUntilNextMonday();
      // const delayMs = getDelayMsUntil(1);
      await scheduleProfileCheckerNotification(rabbit, ch, delayMs);

      ch.ack(msg);
    } catch (err) {
      console.error('profile.checker.init handler error', err);
      ch.nack(msg, false, false);
    }
  };

const profileCheckerHandler = async (dataSource: DataSource) => {
  const userRepository = dataSource.getRepository(UserEntity);
  const resendService = new ResendService();

  const users = await userRepository.find({
    where: {
      active: true,
      email_verified: true,
      entity_role: 'talent',
    },
    relations: {
      talent: {
        profile: true,
        experiences: { frameworks: true },
        projects: { frameworks: true },
        skills: { frameworks: true },
        resumes: true,
      },
    },
  });

  if (users.length === 0) {
    console.log('No users found for Profile checker notification.');
    return;
  }

  const messages = [];

  for (const user of users) {
    const score = getProfileScore(user.talent);
    if (score >= 80) continue; // Only notify if profile score is below 80

    console.log(
      `👋!Sending Profile checker notification to user: ${user.email} (ID: ${user.id})`,
    );

    messages.push({
      to: user.email,
      score,
    });
  }

  try {
    await resendService.batchSend(
      messages.map((m) => ({
        subject: 'Improve your profile',
        to: m.to,
        html: {
          header: 'Improve your profile to get more opportunities!',
          body: `<div style="text-align: center;">
            <p style="text-align: center; font-size: 24px; font-weight: 600;">Your Profile Score is ${m.score}%!</p>
            <p style="text-align: center; font-size: 18px;">Enhance your profile to attract more opportunities and stand out to potential employers!</p>
              <div style="text-align: center; margin-top: 20px;">
                  <a href="${process.env.APP_FRONTEND_URI}/talent/profile" target="_blank">
                      <button style="min-width: 200px; padding: 12px; background-color: ${THEME_PRIMARY_COLOR}; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Improve My Profile</button>
                  </a>
              </div>
            </div>`,
          banner: 'invited.png',
        },
      })),
    );
    console.log('✅ All Profile checker notifications sent successfully!');
  } catch (err) {
    console.error('Error sending Profile checker notification', err);
  }
};

export const profileChecker =
  (rabbit: RabbitMQService, ch: Channel, dataSource: DataSource) =>
  async (msg) => {
    if (!msg) return;

    try {
      const payload = JSON.parse(msg.content.toString());
      console.log('\n========================================');
      console.log('🎉 PROFILE CHECKER NOTIFICATION TRIGGERED!');
      console.log('========================================');
      console.log('Time:', new Date().toISOString());
      console.log('Scheduled for:', payload.scheduledFor);
      console.log('Payload:', payload);

      // CRITICAL: Reschedule FIRST before doing work
      // This ensures next Monday is scheduled even if processing fails
      if (payload.autoReschedule) {
        const delayMs = getDelayUntilNextMonday();
        // const delayMs = getDelayMsUntil(1);
        const nextScheduleDate = new Date(Date.now() + delayMs);

        console.log('🔄 Rescheduling for next execution...');

        await rabbit.publishWithDelay(
          'profile.checker',
          {
            type: 'weekly_profile_checker',
            message: 'Automated profile checker notification',
            autoReschedule: true,
            scheduledFor: nextScheduleDate.toISOString(),
            initiatedBy: 'self-reschedule',
            previousExecutionTime: new Date().toISOString(),
          },
          delayMs,
        );

        lastScheduledTimestamp = Date.now();

        console.log(
          '✅ Next execution scheduled:',
          nextScheduleDate.toISOString(),
        );
        console.log(`⏱️  Delay: ${Math.round(delayMs / 1000 / 60)} minutes`);
      }

      // ============================================
      // DO YOUR WORK HERE
      // ============================================

      console.log('🔄 Processing Profile checker notification tasks...');

      await profileCheckerHandler(dataSource);

      console.log('✅ Profile checker tasks completed!');
      console.log('========================================\n');

      ch.ack(msg);
    } catch (err) {
      console.error('❌ profile.checker handler error', err);
      ch.ack(msg);
    }
  };
