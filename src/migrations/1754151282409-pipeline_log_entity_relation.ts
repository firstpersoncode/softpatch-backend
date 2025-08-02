import { MigrationInterface, QueryRunner } from "typeorm";

export class PipelineLogEntityRelation1754151282409 implements MigrationInterface {
    name = 'PipelineLogEntityRelation1754151282409'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD "clientId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD "agencyId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD "developerId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" ADD "agencyId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" ADD "clientId" integer`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_7c1db3836e526ade22c71223095" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_fcc6cc9dd4d450cc9e4a3e29be9" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_623b831c534d92fc15f6a30cf1a" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" ADD CONSTRAINT "FK_47273d704211ebf45200bf34a34" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" ADD CONSTRAINT "FK_d1a729bb161ec4eccd1119ddb00" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" DROP CONSTRAINT "FK_d1a729bb161ec4eccd1119ddb00"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" DROP CONSTRAINT "FK_47273d704211ebf45200bf34a34"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_623b831c534d92fc15f6a30cf1a"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_fcc6cc9dd4d450cc9e4a3e29be9"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_7c1db3836e526ade22c71223095"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" DROP COLUMN "clientId"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" DROP COLUMN "agencyId"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "developerId"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "agencyId"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "clientId"`);
    }

}
