import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTests1747555428984 implements MigrationInterface {
    name = 'SkillTests1747555428984'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_b7f8adb7b8e7341fd78439d8214"`);
        await queryRunner.query(`ALTER TABLE "developer_skills_skill_tests_skill_tests" DROP CONSTRAINT "FK_5113b4d86e6a806fd190a88d79d"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "skillTestId"`);
        await queryRunner.query(`ALTER TABLE "developer_skills_skill_tests_skill_tests" ADD CONSTRAINT "FK_5113b4d86e6a806fd190a88d79d" FOREIGN KEY ("developerSkillsId") REFERENCES "developer_skills"("id") ON DELETE SET NULL ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills_skill_tests_skill_tests" DROP CONSTRAINT "FK_5113b4d86e6a806fd190a88d79d"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "skillTestId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skills_skill_tests_skill_tests" ADD CONSTRAINT "FK_5113b4d86e6a806fd190a88d79d" FOREIGN KEY ("developerSkillsId") REFERENCES "developer_skills"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_b7f8adb7b8e7341fd78439d8214" FOREIGN KEY ("skillTestId") REFERENCES "skill_tests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
