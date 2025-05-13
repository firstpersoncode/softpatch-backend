import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTest1747058618240 implements MigrationInterface {
    name = 'SkillTest1747058618240'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_test_task_questions" ADD "index" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "skill_test_tasks" ADD "index" integer NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_test_tasks" DROP COLUMN "index"`);
        await queryRunner.query(`ALTER TABLE "skill_test_task_questions" DROP COLUMN "index"`);
    }

}
