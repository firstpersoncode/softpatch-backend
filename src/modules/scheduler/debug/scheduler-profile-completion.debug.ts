// eslint-disable-next-line @typescript-eslint/no-var-requires
require('dotenv').config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app/app.module';
import { SchedulerProfileCompletionService } from '../scheduler-profile-completion.service';
import { UserRepository } from '../../../entities/user.entity';

async function debug() {
  console.log('🚀 Testing Profile Completion reminder..');

  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const userRepository = app.get(UserRepository);
    const profileCompletionService = app.get(SchedulerProfileCompletionService);

    // Get test users
    const testUsers = await userRepository.find({
      where: { entity_role: 'developer' },
    });

    console.log(`Found ${testUsers.length} test users`);

    const mockProfileUsers = testUsers.map((user) => ({
      user,
      developer: { id: 1, userId: user.id },
      profile_completion: 45,
    }));

    await profileCompletionService.sendRemindersToUsers(mockProfileUsers);
    console.log('✅ Profile completion emails sent');

    console.log('\n🎉 All email tests completed!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await app.close();
  }
}

debug();
