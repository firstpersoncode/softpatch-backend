import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTags1747811846342 implements MigrationInterface {
    name = 'SkillTags1747811846342'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "developer_skill_history_tags_frameworks" ("developerSkillHistoryId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_1465aff24bf2def594449ca2cca" PRIMARY KEY ("developerSkillHistoryId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_40287e3139276496f04607b3b1" ON "developer_skill_history_tags_frameworks" ("developerSkillHistoryId") `);
        await queryRunner.query(`CREATE INDEX "IDX_12d15420814ccbd4e919746cf9" ON "developer_skill_history_tags_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "developer_skill_history_tags_frameworks" ADD CONSTRAINT "FK_40287e3139276496f04607b3b16" FOREIGN KEY ("developerSkillHistoryId") REFERENCES "developer_skill_history"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history_tags_frameworks" ADD CONSTRAINT "FK_12d15420814ccbd4e919746cf9b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history_tags_frameworks" DROP CONSTRAINT "FK_12d15420814ccbd4e919746cf9b"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history_tags_frameworks" DROP CONSTRAINT "FK_40287e3139276496f04607b3b16"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_12d15420814ccbd4e919746cf9"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_40287e3139276496f04607b3b1"`);
        await queryRunner.query(`DROP TABLE "developer_skill_history_tags_frameworks"`);
    }

}
