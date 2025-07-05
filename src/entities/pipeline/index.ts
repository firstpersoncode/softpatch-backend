import { PipelineEntity, PipelineRepository } from './pipeline.entity';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from './pipeline_candidate-status.entity';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from './pipeline_candidate.entity';
import {
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository,
} from './pipeline_candidate-note.entity';
import {
  PipelineCandidateNoteFileEntity,
  PipelineCandidateNoteFileRepository,
} from './pipeline_candidate-note-files.entity';

export const pipelineEntities = [
  PipelineEntity,
  PipelineCandidateEntity,
  PipelineCandidateStatusEntity,
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteFileEntity,
];

export const pipelineRepositories = [
  PipelineRepository,
  PipelineCandidateRepository,
  PipelineCandidateStatusRepository,
  PipelineCandidateNoteRepository,
  PipelineCandidateNoteFileRepository,
];
