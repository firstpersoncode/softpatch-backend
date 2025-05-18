import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsMinScore1747591588011 implements MigrationInterface {
    name = 'SkillTestsMinScore1747591588011'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_tests" ADD "min_score" integer`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_tests" DROP COLUMN "min_score"`);
    }

}
