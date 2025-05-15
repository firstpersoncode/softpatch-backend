import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTest1747315410116 implements MigrationInterface {
    name = 'SkillTest1747315410116'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "finished_at"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "skillTestId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "frameworkId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_b7f8adb7b8e7341fd78439d8214" FOREIGN KEY ("skillTestId") REFERENCES "skill_tests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_b7f8adb7b8e7341fd78439d8214"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "frameworkId"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "skillTestId"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "finished_at" TIMESTAMP`);
    }

}
