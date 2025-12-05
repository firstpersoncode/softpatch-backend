import { MigrationInterface, QueryRunner } from "typeorm";

export class ScheduleOwner1764933033031 implements MigrationInterface {
    name = 'ScheduleOwner1764933033031'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP CONSTRAINT "FK_6dbb10bd22ef7c66d3516dc8fe3"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" RENAME COLUMN "recruiterScheduleId" TO "ownerId"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD CONSTRAINT "FK_205ab8edeb39704d9814d3fd102" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP CONSTRAINT "FK_205ab8edeb39704d9814d3fd102"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" RENAME COLUMN "ownerId" TO "recruiterScheduleId"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD CONSTRAINT "FK_6dbb10bd22ef7c66d3516dc8fe3" FOREIGN KEY ("recruiterScheduleId") REFERENCES "recruiter_schedules"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
