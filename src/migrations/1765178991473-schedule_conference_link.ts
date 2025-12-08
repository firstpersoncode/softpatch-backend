import { MigrationInterface, QueryRunner } from "typeorm";

export class ScheduleConferenceLink1765178991473 implements MigrationInterface {
    name = 'ScheduleConferenceLink1765178991473'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD "googleConferenceLink" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP COLUMN "googleConferenceLink"`);
    }

}
