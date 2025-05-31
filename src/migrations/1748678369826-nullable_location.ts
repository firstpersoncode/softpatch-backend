import { MigrationInterface, QueryRunner } from "typeorm";

export class NullableLocation1748678369826 implements MigrationInterface {
    name = 'NullableLocation1748678369826'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_profiles" ALTER COLUMN "company_location" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_profiles" ALTER COLUMN "company_location" SET NOT NULL`);
    }

}
