import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClientSchema1745842546208 implements MigrationInterface {
  name = 'ClientSchema1745842546208';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "client_profiles" ("id" SERIAL NOT NULL, "name" character varying, "currency" character varying, "company_name" character varying, "company_email" character varying, "company_number" character varying, "company_position" character varying, "company_location" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_fc4acd4b04f4a0537e7213f8ddd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "clients" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "userId" integer, CONSTRAINT "REL_4cc48db2edde4703f76fc15ec4" UNIQUE ("profileId"), CONSTRAINT "REL_59c1e5e51addd6ebebf76230b3" UNIQUE ("userId"), CONSTRAINT "PK_f1ab7cf3a5714dbc6bb4e1c28a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_job_stacks" ("id" SERIAL NOT NULL, "required" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "frameworkId" integer, "jobId" integer, CONSTRAINT "PK_6dee7210ed4fd485457d3a11feb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_job_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "jobId" integer, CONSTRAINT "PK_dd80d0a47c344a041546cb4f935" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_jobs" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "description" character varying NOT NULL, "salary_min" character varying, "salary_max" character varying, "years_of_experience" integer NOT NULL, "location" character varying NOT NULL, "timezone" character varying NOT NULL, "work_setup" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "clientId" integer, CONSTRAINT "PK_2b3cf801ee3ba060593224e382e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_jobs_agency_tests_agency_tests" ("clientJobsId" integer NOT NULL, "agencyTestsId" integer NOT NULL, CONSTRAINT "PK_8bffcee0f1352bd950a50f0f78a" PRIMARY KEY ("clientJobsId", "agencyTestsId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_853a05d6993e830048b61e63d8" ON "client_jobs_agency_tests_agency_tests" ("clientJobsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b078a145a8d88591c9fd5d43e9" ON "client_jobs_agency_tests_agency_tests" ("agencyTestsId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_4cc48db2edde4703f76fc15ec40" FOREIGN KEY ("profileId") REFERENCES "client_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_59c1e5e51addd6ebebf76230b37" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_stacks" ADD CONSTRAINT "FK_3a74ff237b3f6e7d56fd392b583" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_stacks" ADD CONSTRAINT "FK_773089b6361aea91ee695ca4831" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_files" ADD CONSTRAINT "FK_b46c6297845ce5889b5cff70e28" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ADD CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_agency_tests_agency_tests" ADD CONSTRAINT "FK_853a05d6993e830048b61e63d8d" FOREIGN KEY ("clientJobsId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_agency_tests_agency_tests" ADD CONSTRAINT "FK_b078a145a8d88591c9fd5d43e96" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs_agency_tests_agency_tests" DROP CONSTRAINT "FK_b078a145a8d88591c9fd5d43e96"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_agency_tests_agency_tests" DROP CONSTRAINT "FK_853a05d6993e830048b61e63d8d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs" DROP CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_files" DROP CONSTRAINT "FK_b46c6297845ce5889b5cff70e28"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_stacks" DROP CONSTRAINT "FK_773089b6361aea91ee695ca4831"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_stacks" DROP CONSTRAINT "FK_3a74ff237b3f6e7d56fd392b583"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_59c1e5e51addd6ebebf76230b37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_4cc48db2edde4703f76fc15ec40"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b078a145a8d88591c9fd5d43e9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_853a05d6993e830048b61e63d8"`,
    );
    await queryRunner.query(
      `DROP TABLE "client_jobs_agency_tests_agency_tests"`,
    );
    await queryRunner.query(`DROP TABLE "client_jobs"`);
    await queryRunner.query(`DROP TABLE "client_job_files"`);
    await queryRunner.query(`DROP TABLE "client_job_stacks"`);
    await queryRunner.query(`DROP TABLE "clients"`);
    await queryRunner.query(`DROP TABLE "client_profiles"`);
  }
}
