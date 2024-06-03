import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateAgencyFields1717402446206 implements MigrationInterface {
  name = 'UpdateAgencyFields1717402446206';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "name_of_person"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "contact_name" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "contact_email" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "company_name" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "address_1" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "address_2" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "city" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "province" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "zipcode" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "zipcode"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "province"`,
    );
    await queryRunner.query(`ALTER TABLE "agency_profiles" DROP COLUMN "city"`);
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "address_2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "address_1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "company_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "contact_email"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "contact_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "name_of_person" character varying NOT NULL`,
    );
  }
}
