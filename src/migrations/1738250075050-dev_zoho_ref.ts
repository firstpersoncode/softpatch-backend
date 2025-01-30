import { MigrationInterface, QueryRunner } from "typeorm";

export class DevZohoRef1738250075050 implements MigrationInterface {
    name = 'DevZohoRef1738250075050'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developers" ADD "zoho_ref" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "zoho_ref"`);
    }

}
