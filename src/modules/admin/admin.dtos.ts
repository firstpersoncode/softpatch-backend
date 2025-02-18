export class InvitedUserDto {
  username: string;
  role: string;
}

export class UsersFiltersDto {
  username?: string;
  roles?: string;
  statuses?: string;
  registered_start?: string;
  registered_end?: string;
  sort: 'ASC' | 'DESC';
  sortBy: string;
  page: string;
  limit: string;
}
