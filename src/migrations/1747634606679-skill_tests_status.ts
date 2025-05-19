import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsStatus1747634606679 implements MigrationInterface {
    name = 'SkillTestsStatus1747634606679'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "status"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "status" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "status"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "status" character varying`);
    }

}
