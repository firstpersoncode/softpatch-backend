import { MigrationInterface, QueryRunner } from 'typeorm';

export class SkillFrameworks1762237747833 implements MigrationInterface {
  name = 'SkillFrameworks1762237747833';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "talent_skills" DROP CONSTRAINT "FK_4e3aa4452ca8222180bb61f5d66"`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills" RENAME COLUMN "frameworkId" TO "custom_frameworks"`,
    );
    await queryRunner.query(
      `CREATE TABLE "talent_skills_frameworks_frameworks" ("talentSkillsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_1875c813281d68648f9790bee8a" PRIMARY KEY ("talentSkillsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa14371fea3924f758cecb983b" ON "talent_skills_frameworks_frameworks" ("talentSkillsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5720b14c46a3dc8243f8703462" ON "talent_skills_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills" DROP COLUMN "custom_frameworks"`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills" ADD "custom_frameworks" jsonb NOT NULL DEFAULT '[]'`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills_frameworks_frameworks" ADD CONSTRAINT "FK_fa14371fea3924f758cecb983b7" FOREIGN KEY ("talentSkillsId") REFERENCES "talent_skills"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills_frameworks_frameworks" ADD CONSTRAINT "FK_5720b14c46a3dc8243f87034628" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "talent_skills_frameworks_frameworks" DROP CONSTRAINT "FK_5720b14c46a3dc8243f87034628"`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills_frameworks_frameworks" DROP CONSTRAINT "FK_fa14371fea3924f758cecb983b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills" DROP COLUMN "custom_frameworks"`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills" ADD "custom_frameworks" integer`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5720b14c46a3dc8243f8703462"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa14371fea3924f758cecb983b"`,
    );
    await queryRunner.query(`DROP TABLE "talent_skills_frameworks_frameworks"`);
    await queryRunner.query(
      `ALTER TABLE "talent_skills" RENAME COLUMN "custom_frameworks" TO "frameworkId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "talent_skills" ADD CONSTRAINT "FK_4e3aa4452ca8222180bb61f5d66" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
