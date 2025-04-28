import { ClientEntity, ClientRepository } from './client.entity';
import {
  ClientJobFileEntity,
  ClientJobFileRepository,
} from './client_job-file.entity';
import {
  ClientJobStackEntity,
  ClientJobStackRepository,
} from './client_job-stack.entity';
import { ClientJobEntity, ClientJobRepository } from './client_job.entity';
import {
  ClientProfileEntity,
  ClientProfileRepository,
} from './client_profile.entity';

export const clientEntities = [
  ClientEntity,
  ClientProfileEntity,
  ClientJobEntity,
  ClientJobFileEntity,
  ClientJobStackEntity,
];

export const clientRepositories = [
  ClientRepository,
  ClientProfileRepository,
  ClientJobRepository,
  ClientJobFileRepository,
  ClientJobStackRepository,
];
