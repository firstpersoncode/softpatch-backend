import { MigrationInterface, QueryRunner } from "typeorm";

export class ScheduleStatus1762595305431 implements MigrationInterface {
    name = 'ScheduleStatus1762595305431'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD "status" character varying NOT NULL DEFAULT 'pending'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP COLUMN "status"`);
    }

}
