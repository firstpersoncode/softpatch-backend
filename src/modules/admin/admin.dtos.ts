export class InvitedUserDto {
  username: string;
  role: 'admin' | 'agency' | 'developer';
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
