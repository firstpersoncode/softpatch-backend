import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestTags1747747374401 implements MigrationInterface {
    name = 'SkillTestTags1747747374401'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "skill_tests_tags_frameworks" ("skillTestsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_5666d1511fac1648696c037e8a3" PRIMARY KEY ("skillTestsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ead87b41430e3eea5f381cda52" ON "skill_tests_tags_frameworks" ("skillTestsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_4c8c11ec3070a82a2977bfba13" ON "skill_tests_tags_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "skill_tests_tags_frameworks" ADD CONSTRAINT "FK_ead87b41430e3eea5f381cda522" FOREIGN KEY ("skillTestsId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "skill_tests_tags_frameworks" ADD CONSTRAINT "FK_4c8c11ec3070a82a2977bfba134" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_tests_tags_frameworks" DROP CONSTRAINT "FK_4c8c11ec3070a82a2977bfba134"`);
        await queryRunner.query(`ALTER TABLE "skill_tests_tags_frameworks" DROP CONSTRAINT "FK_ead87b41430e3eea5f381cda522"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4c8c11ec3070a82a2977bfba13"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ead87b41430e3eea5f381cda52"`);
        await queryRunner.query(`DROP TABLE "skill_tests_tags_frameworks"`);
    }

}
