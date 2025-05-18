import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsUpdatedField1747592571597 implements MigrationInterface {
    name = 'SkillTestsUpdatedField1747592571597'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "updated_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "updated_at"`);
    }

}
