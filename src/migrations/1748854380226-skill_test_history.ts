import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestHistory1748854380226 implements MigrationInterface {
    name = 'SkillTestHistory1748854380226'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" RENAME COLUMN "test_ref" TO "updated_at"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "updated_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "updated_at" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" RENAME COLUMN "updated_at" TO "test_ref"`);
    }

}
