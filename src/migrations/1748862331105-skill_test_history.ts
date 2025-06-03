import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestHistory1748862331105 implements MigrationInterface {
    name = 'SkillTestHistory1748862331105'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "skillTestId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD CONSTRAINT "FK_b87f5881f9932d18d45603a980d" FOREIGN KEY ("skillTestId") REFERENCES "skill_tests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP CONSTRAINT "FK_b87f5881f9932d18d45603a980d"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "skillTestId"`);
    }

}
