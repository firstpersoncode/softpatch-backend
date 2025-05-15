import { MigrationInterface, QueryRunner } from 'typeorm';

export class SkillTest1747246821250 implements MigrationInterface {
  name = 'SkillTest1747246821250';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" DROP CONSTRAINT "FK_1b78c876727c23f85b356509d6b"`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_skills_skill_tests_skill_tests" ("developerSkillsId" integer NOT NULL, "skillTestsId" integer NOT NULL, CONSTRAINT "PK_8a22bbebb93936076b5a4cfbfd9" PRIMARY KEY ("developerSkillsId", "skillTestsId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5113b4d86e6a806fd190a88d79" ON "developer_skills_skill_tests_skill_tests" ("developerSkillsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_168de6acbc2278489bf9ba87fa" ON "developer_skills_skill_tests_skill_tests" ("skillTestsId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP COLUMN "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP CONSTRAINT "UQ_55139e88d1e25cf6804d249aa36"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP COLUMN "frameworkId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "last_login_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD "score" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD "finished_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" ADD CONSTRAINT "FK_1b78c876727c23f85b356509d6b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills_skill_tests_skill_tests" ADD CONSTRAINT "FK_5113b4d86e6a806fd190a88d79d" FOREIGN KEY ("developerSkillsId") REFERENCES "developer_skills"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills_skill_tests_skill_tests" ADD CONSTRAINT "FK_168de6acbc2278489bf9ba87fab" FOREIGN KEY ("skillTestsId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_skills_skill_tests_skill_tests" DROP CONSTRAINT "FK_168de6acbc2278489bf9ba87fab"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills_skill_tests_skill_tests" DROP CONSTRAINT "FK_5113b4d86e6a806fd190a88d79d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" DROP CONSTRAINT "FK_1b78c876727c23f85b356509d6b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP COLUMN "finished_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP COLUMN "score"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "last_login_at"`);
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD "frameworkId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD CONSTRAINT "UQ_55139e88d1e25cf6804d249aa36" UNIQUE ("frameworkId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD "updated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_168de6acbc2278489bf9ba87fa"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5113b4d86e6a806fd190a88d79"`,
    );
    await queryRunner.query(
      `DROP TABLE "developer_skills_skill_tests_skill_tests"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" ADD CONSTRAINT "FK_1b78c876727c23f85b356509d6b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
