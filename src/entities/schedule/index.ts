import { ScheduleEntity, ScheduleRepository } from './schedule.entity';
import {
  ScheduleSlotEntity,
  ScheduleSlotRepository,
} from './schedule_slot.entity';

export const scheduleEntities = [ScheduleEntity, ScheduleSlotEntity];
export const scheduleRepositories = [
  ScheduleRepository,
  ScheduleSlotRepository,
];
