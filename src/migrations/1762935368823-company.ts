import { MigrationInterface, QueryRunner } from "typeorm";

export class Company1762935368823 implements MigrationInterface {
    name = 'Company1762935368823'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "duration_minutes"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "duration_hours"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "duration_days"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP COLUMN "custom_frameworks"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP COLUMN "optional_custom_frameworks"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "duration" integer`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "duration"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD "description" character varying`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD "name" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD "optional_custom_frameworks" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD "custom_frameworks" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "duration_days" integer`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "duration_hours" integer`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "duration_minutes" integer`);
    }

}
