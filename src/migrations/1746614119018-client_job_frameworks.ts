import { MigrationInterface, QueryRunner } from "typeorm";

export class ClientJobFrameworks1746614119018 implements MigrationInterface {
    name = 'ClientJobFrameworks1746614119018'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "client_jobs_optional_frameworks_frameworks" ("clientJobsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_769de096b30c1952660e73509e5" PRIMARY KEY ("clientJobsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b338d6d1bea7281e71864cbf76" ON "client_jobs_optional_frameworks_frameworks" ("clientJobsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_89d64544c90af8da7f45cafa96" ON "client_jobs_optional_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "optional_custom_frameworks" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "client_jobs_optional_frameworks_frameworks" ADD CONSTRAINT "FK_b338d6d1bea7281e71864cbf76b" FOREIGN KEY ("clientJobsId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "client_jobs_optional_frameworks_frameworks" ADD CONSTRAINT "FK_89d64544c90af8da7f45cafa964" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs_optional_frameworks_frameworks" DROP CONSTRAINT "FK_89d64544c90af8da7f45cafa964"`);
        await queryRunner.query(`ALTER TABLE "client_jobs_optional_frameworks_frameworks" DROP CONSTRAINT "FK_b338d6d1bea7281e71864cbf76b"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "optional_custom_frameworks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_89d64544c90af8da7f45cafa96"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b338d6d1bea7281e71864cbf76"`);
        await queryRunner.query(`DROP TABLE "client_jobs_optional_frameworks_frameworks"`);
    }

}
