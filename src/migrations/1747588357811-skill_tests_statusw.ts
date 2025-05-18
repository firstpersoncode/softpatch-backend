import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsStatusw1747588357811 implements MigrationInterface {
    name = 'SkillTestsStatusw1747588357811'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "status" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "status"`);
    }

}
