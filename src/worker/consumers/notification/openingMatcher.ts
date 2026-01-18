import { Channel } from 'amqplib';
import { OpeningEntity } from 'src/entities/opening/opening.entity';
import { UserEntity } from 'src/entities/user.entity';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { ResendService } from 'src/services/resend.service';
import { THEME_PRIMARY_COLOR } from 'src/utils/const';
import { getDelayUntilNextFriday } from 'src/worker/libs/utils';
import { DataSource, IsNull, LessThanOrEqual, MoreThan, Or } from 'typeorm';
import { getProfileScore } from './utils';
import { TalentEntity } from 'src/entities/talent/talent.entity';

let lastScheduledTimestamp: number | null = null;

const scheduleOpeningMatcherNotification = async (
  rabbit: RabbitMQService,
  ch: Channel,
  delayMs: number,
) => {
  try {
    const mainQueue = await ch.checkQueue('opening.matcher');
    const delayQueue = await ch.checkQueue('opening.matcher.delay');

    const totalMessages = mainQueue.messageCount + delayQueue.messageCount;

    if (totalMessages > 0) {
      console.log(
        `📅 Opening matcher schedule already exists (${totalMessages} messages in queues)`,
      );
      return;
    }

    // Also check if we recently scheduled (within last hour) to prevent race conditions
    const now = Date.now();
    if (lastScheduledTimestamp && now - lastScheduledTimestamp < 3600000) {
      console.log(
        '⏭️  Already scheduled opening matcher notification recently, skipping',
      );
      return;
    }

    // const delayMs = getDelayUntilNextMonday();
    const scheduleDate = new Date(Date.now() + delayMs);

    await rabbit.publishWithDelay(
      'opening.matcher',
      {
        type: 'weekly_opening_matcher',
        message: 'Automated opening matcher notification',
        autoReschedule: true,
        scheduledFor: scheduleDate.toISOString(),
        initiatedBy: 'worker',
      },
      delayMs,
    );

    lastScheduledTimestamp = Date.now();

    console.log('🎯 NEW Opening matcher notification scheduled!');
    console.log(`📅 Next Opening matcher: ${scheduleDate.toISOString()}`);
    console.log(`⏱️  Delay: ${Math.round(delayMs / 1000 / 60 / 60)} hours`);
  } catch (err) {
    console.error('Failed to schedule Opening matcher notification:', err);
  }
};

export const openingMatcherInit =
  (rabbit: RabbitMQService, ch: Channel) => async (msg) => {
    if (!msg) return;
    try {
      const payload = JSON.parse(msg.content.toString());
      console.log(
        '📨 Received Opening matcher schedule init check from backend',
      );
      console.log('Timestamp:', payload.timestamp);

      const delayMs = getDelayUntilNextFriday();
      // const delayMs = getDelayMsUntil(1);
      await scheduleOpeningMatcherNotification(rabbit, ch, delayMs);

      ch.ack(msg);
    } catch (err) {
      console.error('opening.matcher.init handler error', err);
      ch.nack(msg, false, false);
    }
  };

const matchOpenings = (talent: TalentEntity, openings: OpeningEntity[]) => {
  const nonCandidateOpenings = openings.filter((opening) =>
    opening.pipelines.every(
      (pipeline) =>
        !pipeline.candidates.some(
          (candidate) => candidate.talent.id === talent.id,
        ),
    ),
  );

  if (nonCandidateOpenings.length === 0) {
    return null;
  }

  const allFrameworkIds = new Set<number>();
  talent.experiences.forEach((exp) =>
    exp.frameworks.forEach(
      (fw) => !allFrameworkIds.has(fw.id) && allFrameworkIds.add(fw.id),
    ),
  );
  talent.projects.forEach((proj) =>
    proj.frameworks.forEach(
      (fw) => !allFrameworkIds.has(fw.id) && allFrameworkIds.add(fw.id),
    ),
  );
  talent.skills.forEach((skill) =>
    skill.frameworks.forEach(
      (fw) => !allFrameworkIds.has(fw.id) && allFrameworkIds.add(fw.id),
    ),
  );

  if (allFrameworkIds.size === 0) {
    return null;
  }

  const matchedSkillsOpenings = nonCandidateOpenings.filter((opening) => {
    const openingFrameworkIds = new Set<number>();
    opening.frameworks.forEach(
      (fw) => !openingFrameworkIds.has(fw.id) && openingFrameworkIds.add(fw.id),
    );
    opening.optional_frameworks.forEach(
      (fw) => !openingFrameworkIds.has(fw.id) && openingFrameworkIds.add(fw.id),
    );

    for (const fwId of allFrameworkIds) {
      if (openingFrameworkIds.has(fwId)) {
        return true;
      }
    }
    return false;
  });

  if (matchedSkillsOpenings.length === 0) {
    return null;
  }

  const sortedOpeningsByProfile = matchedSkillsOpenings.sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;

    if (talent.profile?.country && a.location === talent.profile.country) {
      scoreA += 10;
    }
    if (talent.profile?.country && b.location === talent.profile.country) {
      scoreB += 10;
    }

    const aFrameworkIds = new Set<number>();
    a.frameworks.forEach((fw) => aFrameworkIds.add(fw.id));
    a.optional_frameworks.forEach((fw) => aFrameworkIds.add(fw.id));

    const bFrameworkIds = new Set<number>();
    b.frameworks.forEach((fw) => bFrameworkIds.add(fw.id));
    b.optional_frameworks.forEach((fw) => bFrameworkIds.add(fw.id));

    let aMatchCount = 0;
    let bMatchCount = 0;

    for (const fwId of allFrameworkIds) {
      if (aFrameworkIds.has(fwId)) {
        aMatchCount += 1;
      }
      if (bFrameworkIds.has(fwId)) {
        bMatchCount += 1;
      }
    }

    scoreA += aMatchCount;
    scoreB += bMatchCount;

    return scoreB - scoreA; // Descending order
  });

  return sortedOpeningsByProfile;
};

const openingMatcherHandler = async (dataSource: DataSource) => {
  const userRepository = dataSource.getRepository(UserEntity);
  const openingRepository = dataSource.getRepository(OpeningEntity);
  const resendService = new ResendService();

  const activeOpenings = await openingRepository.find({
    where: {
      pipelines: {
        finished_at: IsNull(),
        start_date: LessThanOrEqual(new Date()),
        end_date: Or(IsNull(), MoreThan(new Date())),
      },
    },
    relations: {
      company: {
        profile: true,
      },
      frameworks: true,
      optional_frameworks: true,
      pipelines: {
        candidates: {
          talent: true,
        },
      },
    },
  });

  if (activeOpenings.length === 0) {
    console.log(
      'No active openings with pipelines found. Skipping notifications.',
    );
    return;
  }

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
    console.log('No active talents found. Skipping notifications.');
    return;
  }

  const messages = [];

  for (const user of users) {
    const score = getProfileScore(user.talent);
    if (score < 80) continue; // Only notify if profile score is above 80
    const matchedOpenings = matchOpenings(user.talent, activeOpenings);
    if (!matchedOpenings || matchedOpenings.length === 0) continue;

    console.log(
      `👋!Sending Opening matcher notification to user: ${user.email} (ID: ${user.id})`,
    );

    const renderInfo = (opening: OpeningEntity) => {
      const info = [];
      if (opening.location) {
        info.push({
          icon: '📍',
          text: opening.location,
        });
      }

      if (opening.work_setup) {
        info.push({
          icon: '🏢',
          text: opening.work_setup,
        });
      }

      if (opening.job_arrangement) {
        info.push({
          icon: '💼',
          text: opening.job_arrangement,
        });
      }

      if (info.length === 0) {
        return '';
      }

      return `<div style="margin-top: 8px; margin-bottom: 8px;">
          ${info
            .map(
              (item) =>
                `<span style="margin-right: 12px; font-size: 12px; border: 1px solid #ccc; padding: 4px 8px; border-radius: 4px;">${item.icon} ${item.text}</span>`,
            )
            .join('')}
        </div>`;
    };

    const openingsListHtml = matchedOpenings
      .map(
        (opening) => `
        <div style="border: 1px solid #eee; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
          <h2 style="margin: 0 0 8px 0; font-size: 20px;">${opening.title}</h2>
          <p style="margin: 0 0 8px 0; color: #555;">${
            opening.company.profile.name
          }</p>
          ${renderInfo(opening)}
          <a href="${
            process.env.APP_FRONTEND_URI
          }/openings/${opening.slug}" target="_blank" style="text-decoration: none;">
            <button style="padding: 10px 16px; background-color: ${THEME_PRIMARY_COLOR}; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">View Opening</button>
          </a>
        </div>
      `,
      )
      .join('');

    messages.push({ to: user.email, openingsListHtml });
  }

  try {
    await resendService.batchSend(
      messages.map((m) => ({
        subject: 'Openings matched!',
        to: m.to,
        html: {
          header: 'Openings matched for you!',
          body: `<div style="text-align: center;">
          <p style="text-align: center; font-size: 24px; font-weight: 600;">We found some openings that match your profile</p>
          <p style="text-align: center; font-size: 18px;">These openings might be a great fit for your new journey!</p>
          <div style="text-align: left; max-width: 600px; margin: 12px auto;">
            ${m.openingsListHtml}
          </div>
            <div style="text-align: center; margin-top: 20px;">
                <a href="${process.env.APP_FRONTEND_URI}/openings" target="_blank">
                    <button style="min-width: 200px; padding: 12px; background-color: ${THEME_PRIMARY_COLOR}; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">See Openings</button>
                </a>
            </div>
          </div>`,
          // banner: 'invited.png',
        },
      })),
    );
  } catch (err) {
    console.error('Error sending Opening matcher notification', err);
  }
};

export const openingMatcher =
  (rabbit: RabbitMQService, ch: Channel, dataSource: DataSource) =>
  async (msg) => {
    if (!msg) return;

    try {
      const payload = JSON.parse(msg.content.toString());
      console.log('\n========================================');
      console.log('🎉 OPENING MATCHER NOTIFICATION TRIGGERED!');
      console.log('========================================');
      console.log('Time:', new Date().toISOString());
      console.log('Scheduled for:', payload.scheduledFor);
      console.log('Payload:', payload);

      // CRITICAL: Reschedule FIRST before doing work
      // This ensures next Monday is scheduled even if processing fails
      if (payload.autoReschedule) {
        const delayMs = getDelayUntilNextFriday();
        // const delayMs = getDelayMsUntil(1);
        const nextScheduleDate = new Date(Date.now() + delayMs);

        console.log('🔄 Rescheduling for next execution...');

        await rabbit.publishWithDelay(
          'opening.matcher',
          {
            type: 'weekly_opening_matcher',
            message: 'Automated opening matcher notification',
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

      console.log('🔄 Processing Opening matcher notification tasks...');

      await openingMatcherHandler(dataSource);

      console.log('✅ Opening matcher tasks completed!');
      console.log('========================================\n');

      ch.ack(msg);
    } catch (err) {
      console.error('❌ opening.matcher handler error', err);
      ch.ack(msg);
    }
  };
