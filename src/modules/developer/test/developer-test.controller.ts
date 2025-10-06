import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  SkillTestResultDto,
  SkillTestWithQuestionsCount,
  TestsFiltersDto,
} from '../developer.dtos';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { MessageDto } from 'src/dtos/response.dtos';
import { Session } from 'src/params/session.param';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { DeveloperTestService } from './developer-test.service';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { DeveloperTestTakingService } from './developer-test-taking.service';
import { SkillTestTaskQuestionEntity } from 'src/entities/skill-test/skill-test_task-question.entity';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';
import {
  DeveloperSkillHistoryEntity,
  DeveloperSkillTaskHistoryLogs,
} from 'src/entities/developer/developer_skill-history.entity';
import { SkillTestTaskEntity } from 'src/entities/skill-test/skill-test_task.entity';

@Controller('api/developer/tests')
export class DeveloperTestController {
  constructor(
    private readonly developerTestService: DeveloperTestService,
    private readonly developerTestTakingService: DeveloperTestTakingService,
  ) {}

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query() filters: TestsFiltersDto,
    @Query('ids') ids: string,
  ): Promise<SkillTestWithQuestionsCount[] | SkillTestEntity[]> {
    if (ids) {
      const idArray = ids.split(',').map(Number);
      return this.developerTestService.getTestsByIds(idArray);
    }
    return this.developerTestService.getTests(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query() filters: TestsFiltersDto,
  ): Promise<number> {
    return this.developerTestService.countTests(session, filters);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('suggestions')
  async getSuggestedSkills(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<FrameworkEntity[]> {
    return this.developerTestService.getSuggestedSkills(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('suggestion-skills')
  async getSuggestedSkillTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<SkillTestWithQuestionsCount[]> {
    return this.developerTestService.getSuggestedSkillTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('on-going')
  async getOnGoingTests(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<DeveloperSkillHistoryEntity[]> {
    return this.developerTestTakingService.getOnGoingTests(session);
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('results')
  async getResults(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Query('testIds') testIds: string,
  ): Promise<SkillTestResultDto> {
    return this.developerTestTakingService.getResults(
      session,
      testIds.split(',').map(Number),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getTest(@Param('id') id: string): Promise<SkillTestWithQuestionsCount> {
    return this.developerTestService.getTest(Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/start')
  async startTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<SkillTestEntity> {
    return this.developerTestTakingService.startTest(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/access')
  async getTakenTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<SkillTestEntity> {
    return this.developerTestTakingService.getTest(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post(':id/log')
  async setLog(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Body() log: DeveloperSkillTaskHistoryLogs,
  ): Promise<MessageDto> {
    await this.developerTestTakingService.setLog(session, Number(id), log);
    return { message: 'Log saved successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/task')
  async getTask(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<SkillTestTaskEntity | string> {
    return this.developerTestTakingService.getTask(session, Number(id));
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/history')
  async getHistory(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
  ): Promise<{ answered: any[]; skipped: any[] }> {
    return this.developerTestTakingService.getHistory(
      session,
      Number(id),
      Number(taskId),
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/question')
  async getQuestion(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
    @Query('questionId') questionId: string | null,
  ): Promise<SkillTestTaskQuestionEntity | string> {
    return this.developerTestTakingService.getQuestion(
      session,
      Number(id),
      Number(taskId),
      questionId ? Number(questionId) : null,
    );
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/question/skip')
  async skipQuestion(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
    @Query('questionId') questionId: string,
  ): Promise<MessageDto> {
    await this.developerTestTakingService.skipQuestion(
      session,
      Number(id),
      Number(taskId),
      Number(questionId),
    );

    return { message: 'Question skipped successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/question/submit')
  async submitAnswer(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
    @Query('taskId') taskId: string,
    @Query('questionId') questionId: string,
    @Query('oid') oid: string,
  ): Promise<MessageDto> {
    await this.developerTestTakingService.submitAnswer(
      session,
      Number(id),
      Number(taskId),
      Number(questionId),
      Number(oid),
    );

    return { message: 'Answer submitted successfully' };
  }

  @Roles(['developer'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id/submit')
  async submitTest(
    @Session('developer')
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    @Param('id') id: string,
  ): Promise<MessageDto> {
    const ids = await this.developerTestTakingService.submitTest(
      session,
      Number(id),
    );

    return { message: 'Test submitted successfully', data: ids };
  }
}
