import { MigrationInterface, QueryRunner } from "typeorm";

export class JobUpdatedAtField1752052476743 implements MigrationInterface {
    name = 'JobUpdatedAtField1752052476743'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pipeline_candidates" DROP CONSTRAINT "FK_b383bdd1d8633bafe1bff5363f9"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidates" DROP CONSTRAINT "REL_b383bdd1d8633bafe1bff5363f"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidates" DROP COLUMN "statusId"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "updated_at" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidates" ADD "statusId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidates" ADD CONSTRAINT "REL_b383bdd1d8633bafe1bff5363f" UNIQUE ("statusId")`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidates" ADD CONSTRAINT "FK_b383bdd1d8633bafe1bff5363f9" FOREIGN KEY ("statusId") REFERENCES "pipeline_candidate_statuses"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
