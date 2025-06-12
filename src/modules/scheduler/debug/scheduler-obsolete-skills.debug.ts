// eslint-disable-next-line @typescript-eslint/no-var-requires
require('dotenv').config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app/app.module';
import { SchedulerObsoleteSkillsService } from '../scheduler-obsolete-skills.service';
import { UserRepository } from '../../../entities/user.entity';

async function debug() {
  console.log('🚀 Testing Obsolete Skills reminder...');

  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const userRepository = app.get(UserRepository);
    const obsoleteSkillsService = app.get(SchedulerObsoleteSkillsService);

    // Get test users
    const testUsers = await userRepository.find({
      where: { entity_role: 'developer' },
    });

    console.log(`Found ${testUsers.length} test users`);

    const mockObsoleteUsers = testUsers.map((user) => ({
      user,
      obsolete_skills: [
        { framework: { id: 1, name: 'React' }, message: '2 years ago' },
        { framework: { id: 2, name: 'Node.js' }, message: '1 year ago' },
      ],
    }));

    await obsoleteSkillsService.sendRemindersToUsers(mockObsoleteUsers);
    console.log('✅ Obsolete skills emails sent');
    console.log('\n🎉 All email tests completed!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await app.close();
  }
}

debug();
