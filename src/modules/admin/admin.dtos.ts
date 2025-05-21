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
