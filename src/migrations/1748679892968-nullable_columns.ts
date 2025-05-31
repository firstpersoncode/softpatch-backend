import { MigrationInterface, QueryRunner } from "typeorm";

export class NullableColumns1748679892968 implements MigrationInterface {
    name = 'NullableColumns1748679892968'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "contact_name" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "contact_email" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "currency" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "company_name" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "company_email" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "address_1" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "city" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "country" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "zipcode" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "zipcode" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "country" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "city" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "address_1" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "company_email" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "company_name" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "currency" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "contact_email" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "contact_name" SET NOT NULL`);
    }

}
