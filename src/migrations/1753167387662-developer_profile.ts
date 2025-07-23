import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperProfile1753167387662 implements MigrationInterface {
    name = 'DeveloperProfile1753167387662'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "start_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "end_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "timezone" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "end_work_date" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "start_work_hours" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "end_work_hours" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "end_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "start_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "end_work_date"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" DROP COLUMN "timezone"`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "end_work_hours" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_settings" ADD "start_work_hours" character varying`);
    }

}
