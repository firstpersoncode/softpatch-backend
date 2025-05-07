import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClientJobFrameworks1746608528502 implements MigrationInterface {
  name = 'ClientJobFrameworks1746608528502';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "client_jobs_frameworks_frameworks" ("clientJobsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_557d1565985ed764ab4dd200444" PRIMARY KEY ("clientJobsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8deaf1fb817192a5373849494" ON "client_jobs_frameworks_frameworks" ("clientJobsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8fa38ed0e2c6906f8c0442dba1" ON "client_jobs_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ADD "custom_frameworks" jsonb NOT NULL DEFAULT '[]'`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" ADD CONSTRAINT "FK_d8deaf1fb817192a5373849494a" FOREIGN KEY ("clientJobsId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" ADD CONSTRAINT "FK_8fa38ed0e2c6906f8c0442dba18" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" DROP CONSTRAINT "FK_8fa38ed0e2c6906f8c0442dba18"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" DROP CONSTRAINT "FK_d8deaf1fb817192a5373849494a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs" DROP COLUMN "custom_frameworks"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8fa38ed0e2c6906f8c0442dba1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d8deaf1fb817192a5373849494"`,
    );
    await queryRunner.query(`DROP TABLE "client_jobs_frameworks_frameworks"`);
  }
}
