import { MigrationInterface, QueryRunner } from "typeorm";

export class AdminRole1739842386093 implements MigrationInterface {
    name = 'AdminRole1739842386093'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "admins" ADD "role" character varying NOT NULL DEFAULT 'default'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "role"`);
    }

}
