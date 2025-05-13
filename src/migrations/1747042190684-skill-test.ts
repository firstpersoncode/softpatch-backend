import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTest1747042190684 implements MigrationInterface {
    name = 'SkillTest1747042190684'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "skill_tests_frameworks_frameworks" ("skillTestsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_bc969144cdcf81d607eef5c7feb" PRIMARY KEY ("skillTestsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_742724d7a538808cc0dd80193c" ON "skill_tests_frameworks_frameworks" ("skillTestsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_1b78c876727c23f85b356509d6" ON "skill_tests_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`CREATE TABLE "skill_tests_developers_developers" ("skillTestsId" integer NOT NULL, "developersId" integer NOT NULL, CONSTRAINT "PK_5c9e8be710a1e0d4dfcc1c93682" PRIMARY KEY ("skillTestsId", "developersId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7325cc12377d106949e3278b85" ON "skill_tests_developers_developers" ("skillTestsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_350da5ae348bb4b336b4769271" ON "skill_tests_developers_developers" ("developersId") `);
        await queryRunner.query(`ALTER TABLE "skill_tests_frameworks_frameworks" ADD CONSTRAINT "FK_742724d7a538808cc0dd80193c3" FOREIGN KEY ("skillTestsId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "skill_tests_frameworks_frameworks" ADD CONSTRAINT "FK_1b78c876727c23f85b356509d6b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "skill_tests_developers_developers" ADD CONSTRAINT "FK_7325cc12377d106949e3278b85c" FOREIGN KEY ("skillTestsId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "skill_tests_developers_developers" ADD CONSTRAINT "FK_350da5ae348bb4b336b47692717" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_tests_developers_developers" DROP CONSTRAINT "FK_350da5ae348bb4b336b47692717"`);
        await queryRunner.query(`ALTER TABLE "skill_tests_developers_developers" DROP CONSTRAINT "FK_7325cc12377d106949e3278b85c"`);
        await queryRunner.query(`ALTER TABLE "skill_tests_frameworks_frameworks" DROP CONSTRAINT "FK_1b78c876727c23f85b356509d6b"`);
        await queryRunner.query(`ALTER TABLE "skill_tests_frameworks_frameworks" DROP CONSTRAINT "FK_742724d7a538808cc0dd80193c3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_350da5ae348bb4b336b4769271"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7325cc12377d106949e3278b85"`);
        await queryRunner.query(`DROP TABLE "skill_tests_developers_developers"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1b78c876727c23f85b356509d6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_742724d7a538808cc0dd80193c"`);
        await queryRunner.query(`DROP TABLE "skill_tests_frameworks_frameworks"`);
    }

}
