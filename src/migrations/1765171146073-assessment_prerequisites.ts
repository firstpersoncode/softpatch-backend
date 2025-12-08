import { MigrationInterface, QueryRunner } from "typeorm";

export class AssessmentPrerequisites1765171146073 implements MigrationInterface {
    name = 'AssessmentPrerequisites1765171146073'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" ADD "prerequisites" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "prerequisites"`);
    }

}
