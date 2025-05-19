import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsLevel1747658475147 implements MigrationInterface {
    name = 'SkillTestsLevel1747658475147'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "level" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "level"`);
    }

}
