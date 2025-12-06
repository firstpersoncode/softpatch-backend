import { MigrationInterface, QueryRunner } from "typeorm";

export class CalendarEventId1765033680231 implements MigrationInterface {
    name = 'CalendarEventId1765033680231'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD "googleCalendarEventId" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP COLUMN "googleCalendarEventId"`);
    }

}
