import { MigrationInterface, QueryRunner } from "typeorm";

export class LogRelation1754311427213 implements MigrationInterface {
    name = 'LogRelation1754311427213'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_slots" DROP CONSTRAINT "FK_b112e37e023d6e53d575aa959a2"`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" ADD CONSTRAINT "UQ_b112e37e023d6e53d575aa959a2" UNIQUE ("logId")`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" ADD CONSTRAINT "FK_b112e37e023d6e53d575aa959a2" FOREIGN KEY ("logId") REFERENCES "pipeline_candidate_statuses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_slots" DROP CONSTRAINT "FK_b112e37e023d6e53d575aa959a2"`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" DROP CONSTRAINT "UQ_b112e37e023d6e53d575aa959a2"`);
        await queryRunner.query(`ALTER TABLE "schedule_slots" ADD CONSTRAINT "FK_b112e37e023d6e53d575aa959a2" FOREIGN KEY ("logId") REFERENCES "pipeline_candidate_statuses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
