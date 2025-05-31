import { MigrationInterface, QueryRunner } from "typeorm";

export class ProviderColumn1748691898079 implements MigrationInterface {
    name = 'ProviderColumn1748691898079'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "provider"`);
        await queryRunner.query(`ALTER TABLE "auths" ADD "provider" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auths" DROP COLUMN "provider"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "provider" character varying`);
    }

}
