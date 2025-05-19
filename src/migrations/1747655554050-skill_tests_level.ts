import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsLevel1747655554050 implements MigrationInterface {
    name = 'SkillTestsLevel1747655554050'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_tests" ADD "level" character varying NOT NULL DEFAULT 'Intermediate'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_tests" DROP COLUMN "level"`);
    }

}
