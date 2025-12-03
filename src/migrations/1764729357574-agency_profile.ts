import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyProfile1764729357574 implements MigrationInterface {
    name = 'AgencyProfile1764729357574'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "location"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "timezone"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "website" character varying`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "email" character varying`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "address" character varying`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "country" character varying`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "name" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "name" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "country"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "address"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "email"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "website"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "timezone" character varying`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "location" character varying`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD "description" character varying`);
    }

}
