import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyTestDurationFields1739846930577 implements MigrationInterface {
    name = 'AgencyTestDurationFields1739846930577'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP COLUMN "duration"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD "duration_minutes" integer`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD "duration_hours" integer`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD "duration_days" integer`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP COLUMN "duration_days"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP COLUMN "duration_hours"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP COLUMN "duration_minutes"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD "duration" character varying NOT NULL`);
    }

}
