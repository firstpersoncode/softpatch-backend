// eslint-disable-next-line @typescript-eslint/no-var-requires
require('dotenv').config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app/app.module';
import { SchedulerNewSkillTestsService } from '../scheduler-new-skill-tests.service';
import { UserRepository } from '../../../entities/user.entity';

async function debug() {
  console.log('🚀 Testing Obsolete Skills reminder...');

  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const userRepository = app.get(UserRepository);
    const newSkillTestsService = app.get(SchedulerNewSkillTestsService);

    // Get test users
    const testUsers = await userRepository.find({
      where: { entity_role: 'developer' },
    });

    console.log(`Found ${testUsers.length} test users`);

    const mockEligibleUsers = testUsers.map((user) => ({
      user,
      matchedSkillTests: [
        {
          skillTest: {
            id: 1,
            title: 'React Advanced Test',
            description: 'Test your React skills',
            level: 'Advanced',
            frameworks: [{ id: 1, name: 'React' }],
            tags: [{ id: 1, name: 'Frontend' }],
          },
          matchScore: 5,
          matchedFrameworks: ['React'],
          matchedTags: ['Frontend'],
        },
      ],
    }));

    await newSkillTestsService.sendNotificationsToUsers(mockEligibleUsers);
    console.log('✅ New skill tests emails sent');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await app.close();
  }
}

debug();
