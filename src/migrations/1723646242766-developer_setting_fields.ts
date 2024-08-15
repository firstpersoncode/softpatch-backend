import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperSettingFields1723646242766 implements MigrationInterface {
    name = 'DeveloperSettingFields1723646242766'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "visibility"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "preferences"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_status" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_location" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_work_setup" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_employment_status" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_start_work_hours" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_end_work_hours" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_start_work_date" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_start_work_date"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_end_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_start_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_employment_status"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_work_setup"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_location"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_status"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "preferences" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "visibility" character varying`);
    }

}
