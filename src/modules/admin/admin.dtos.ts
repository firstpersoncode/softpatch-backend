import { FrameworkEntity } from 'src/entities/framework.entity';

export class InvitedUserDto {
  username: string;
  role: 'admin' | 'agency' | 'developer' | 'client';
}

export class UsersFiltersDto {
  search?: string;
  roles?: string;
  statuses?: string;
  registered_start?: string;
  registered_end?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}

export class FrameworksFiltersDto {
  search?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}

export class FrameworkDto {
  id?: number;
  name: string;
  description?: string;
  icon?: string;
}

export class TaskDto {
  temp_ref?: any;
  id?: number;
  name: string;
  published?: boolean;
  description: string;
  points?: number;
  index?: number;
  questions?: {
    id?: number;
    type: string;
    description?: string;
    index?: number;
    options?: {
      oid?: number;
      case: string;
      value: any;
    }[];
  }[];
  files?: {
    id?: number;
    name: string;
    location: string;
    temp_task_ref?: any;
  }[];
}

export class AdminTestDto {
  id?: number;
  published?: boolean;
  title: string;
  description: string;
  duration_minutes?: number;
  duration_hours?: number;
  duration_days?: number;
  frameworks: FrameworkDto[];
  tags: FrameworkDto[];
  level?: string;
  min_score?: number;
  tasks?: TaskDto[];
}

export class TestsFiltersDto {
  search?: string;
  published?: string;
  frameworks?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}

export class TestGeneratedTaskQuestionOptionDto {
  case: string;
  value: boolean;
}

export class TestGeneratedTaskQuestionDto {
  type: string;
  description: string;
  options: Array<TestGeneratedTaskQuestionOptionDto>;
}

export class TestGeneratedTaskDto {
  name: string;
  description: string;
  questions: Array<TestGeneratedTaskQuestionDto>;
}

export class TestGeneratedDto {
  title?: string;
  description?: string;
  level?: string;
  tasks?: Array<TestGeneratedTaskDto>;
  frameworks?: FrameworkEntity[];
  tags?: FrameworkEntity[];
  duration_minutes?: number;
}
export class TestGeneratePromptDto {
  prompt: string;
  fileAnalysis?: string;
  settings?: {
    level: string;
    taskCount: number;
    questionRange: {
      min: number;
      max: number;
    };
    answerRange: {
      min: number;
      max: number;
    };
    frameworks: FrameworkEntity[];
    duration_minutes: number;
  };
  test?: TestGeneratedDto;
  taskIndex?: number;
  questionIndex?: number;
  optionIndex?: number;
}
