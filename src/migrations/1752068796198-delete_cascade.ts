import { MigrationInterface, QueryRunner } from "typeorm";

export class DeleteCascade1752068796198 implements MigrationInterface {
    name = 'DeleteCascade1752068796198'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP CONSTRAINT "FK_a34c384db1d93c008a4adc8d742"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_94044996ea57477c9c0ef02a62f"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" DROP CONSTRAINT "FK_6fda098b45115742d33cd1d0888"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD CONSTRAINT "FK_a34c384db1d93c008a4adc8d742" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_94044996ea57477c9c0ef02a62f" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" ADD CONSTRAINT "FK_6fda098b45115742d33cd1d0888" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" DROP CONSTRAINT "FK_6fda098b45115742d33cd1d0888"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_94044996ea57477c9c0ef02a62f"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP CONSTRAINT "FK_a34c384db1d93c008a4adc8d742"`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_notes" ADD CONSTRAINT "FK_6fda098b45115742d33cd1d0888" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_94044996ea57477c9c0ef02a62f" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD CONSTRAINT "FK_a34c384db1d93c008a4adc8d742" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
