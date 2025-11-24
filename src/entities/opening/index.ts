import { OpeningEntity, OpeningRepository } from './opening.entity';
import {
  OpeningCandidateEntity,
  OpeningCandidateRepository,
} from './opening_candidate.entity';
import {
  OpeningCandidateNoteEntity,
  OpeningCandidateNoteRepository,
} from './opening_candidate_note.entity';
import {
  OpeningCandidateNoteFileEntity,
  OpeningCandidateNoteFileRepository,
} from './opening_candidate_note_file.entity';
import {
  OpeningCandidateScheduleEntity,
  OpeningCandidateScheduleRepository,
} from './opening_candidate_schedule.entity';
import {
  OpeningLabelEntity,
  OpeningLabelRepository,
} from './opening_label.entity';
import {
  OpeningPipelineEntity,
  OpeningPipelineRepository,
} from './opening_pipeline.entity';

export const openingEntities = [
  OpeningEntity,
  OpeningCandidateEntity,
  OpeningPipelineEntity,
  OpeningCandidateNoteEntity,
  OpeningCandidateNoteFileEntity,
  OpeningCandidateScheduleEntity,
  OpeningLabelEntity,
];

export const openingRepositories = [
  OpeningRepository,
  OpeningCandidateRepository,
  OpeningPipelineRepository,
  OpeningCandidateNoteRepository,
  OpeningCandidateNoteFileRepository,
  OpeningCandidateScheduleRepository,
  OpeningLabelRepository,
];
