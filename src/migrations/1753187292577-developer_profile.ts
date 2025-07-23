import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperProfile1753187292577 implements MigrationInterface {
    name = 'DeveloperProfile1753187292577'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "location"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "work_setup"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "timezone"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "locations" text array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "work_setups" text array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "job_arrangements" text array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "timezones" text array NOT NULL DEFAULT '{}'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "timezones"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "job_arrangements"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "work_setups"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "locations"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "timezone" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "work_setup" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "location" character varying`);
    }

}
