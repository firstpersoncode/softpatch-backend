import { MigrationInterface, QueryRunner } from "typeorm";

export class LogRelation1754303989620 implements MigrationInterface {
    name = 'LogRelation1754303989620'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD "jobId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD "testId" integer`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" ADD "logId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_ac861eb7dbe86b1a753365daf2c" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_9a56bd9f9b4b27ef32d8c926120" FOREIGN KEY ("testId") REFERENCES "organization_tests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" ADD CONSTRAINT "FK_b112e37e023d6e53d575aa959a2" FOREIGN KEY ("logId") REFERENCES "pipeline_candidate_statuses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_slots" DROP CONSTRAINT "FK_b112e37e023d6e53d575aa959a2"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_9a56bd9f9b4b27ef32d8c926120"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_ac861eb7dbe86b1a753365daf2c"`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" DROP COLUMN "logId"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "testId"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "jobId"`);
    }

}
