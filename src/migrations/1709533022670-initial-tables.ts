import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialTables1709533022670 implements MigrationInterface {
  name = 'InitialTables1709533022670';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying NOT NULL, "password" character varying NOT NULL, "role" character varying NOT NULL, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "customers" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "userId" integer, CONSTRAINT "REL_b8512aa9cef03d90ed5744c94d" UNIQUE ("userId"), CONSTRAINT "PK_133ec679a801fab5e070f73d3ea" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developers" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "age" integer NOT NULL, "country" character varying NOT NULL, "about" character varying, "backgrounds" jsonb, "certifications" jsonb, "experiences" jsonb, "userId" integer, CONSTRAINT "REL_3cef899df27e32176b17ac7332" UNIQUE ("userId"), CONSTRAINT "PK_247719240b950bd26dec14bdd21" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_developers" ("id" SERIAL NOT NULL, "name_of_developer" character varying NOT NULL, "dev_email_address" character varying NOT NULL, "agencyId" integer, CONSTRAINT "PK_c72f46347419400264cdc050dc3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_jobs" ("id" SERIAL NOT NULL, "job_title" character varying NOT NULL, "job_description" character varying NOT NULL, "salary_range" character varying NOT NULL, "years_experience" integer NOT NULL, "status" character varying NOT NULL, "agencyId" integer, CONSTRAINT "PK_f1d35d4ccf02b254d7d631c3cdf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_tests" ("id" SERIAL NOT NULL, "skilltest_title" character varying NOT NULL, "category" character varying NOT NULL, "test_link" character varying NOT NULL, "assigned_developer" character varying NOT NULL, "status" character varying NOT NULL, "agencyId" integer, CONSTRAINT "PK_b9e610ed312d7d7681520df80a0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_trainings" ("id" SERIAL NOT NULL, "training_title" character varying NOT NULL, "category" character varying NOT NULL, "training_link" character varying NOT NULL, "assigned_developer" character varying NOT NULL, "status" character varying NOT NULL, "agencyId" integer, CONSTRAINT "PK_560af84fbb874c2264b45c8da73" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agencies" ("id" SERIAL NOT NULL, "name_of_person" character varying NOT NULL, "agency_currency" character varying NOT NULL, "email_address" character varying NOT NULL, "country" character varying NOT NULL, "userId" integer, CONSTRAINT "REL_814f782253240dddd578be5f99" UNIQUE ("userId"), CONSTRAINT "PK_8ab1f1f53f56c8255b0d7e68b28" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "customers" ADD CONSTRAINT "FK_b8512aa9cef03d90ed5744c94d7" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_3cef899df27e32176b17ac73320" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD CONSTRAINT "FK_903c2d44c23b78619d4ca5196bc" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" ADD CONSTRAINT "FK_d4ad5a77a9e13b1a4dd4a6f513a" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" ADD CONSTRAINT "FK_a34c384db1d93c008a4adc8d742" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" ADD CONSTRAINT "FK_4c5a1f9eb6c02efd7f3893e657c" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_814f782253240dddd578be5f998" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_814f782253240dddd578be5f998"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" DROP CONSTRAINT "FK_4c5a1f9eb6c02efd7f3893e657c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" DROP CONSTRAINT "FK_a34c384db1d93c008a4adc8d742"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" DROP CONSTRAINT "FK_d4ad5a77a9e13b1a4dd4a6f513a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP CONSTRAINT "FK_903c2d44c23b78619d4ca5196bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_3cef899df27e32176b17ac73320"`,
    );
    await queryRunner.query(
      `ALTER TABLE "customers" DROP CONSTRAINT "FK_b8512aa9cef03d90ed5744c94d7"`,
    );
    await queryRunner.query(`DROP TABLE "agencies"`);
    await queryRunner.query(`DROP TABLE "agency_trainings"`);
    await queryRunner.query(`DROP TABLE "agency_tests"`);
    await queryRunner.query(`DROP TABLE "agency_jobs"`);
    await queryRunner.query(`DROP TABLE "agency_developers"`);
    await queryRunner.query(`DROP TABLE "developers"`);
    await queryRunner.query(`DROP TABLE "customers"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
