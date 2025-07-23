import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperProfile1753240423557 implements MigrationInterface {
    name = 'DeveloperProfile1753240423557'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "work_setup" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "job_arrangement" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "location" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "timezone" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "timezone"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "location"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "job_arrangement"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "work_setup"`);
    }

}
