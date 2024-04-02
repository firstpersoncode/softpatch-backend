import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdjustDeveloperEntity1711573777840 implements MigrationInterface {
  name = 'AdjustDeveloperEntity1711573777840';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "location"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP COLUMN "year"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "job_title" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "nationality" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" ADD "degree" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD "start_year" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD "end_year" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD "achievement" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" ALTER COLUMN "company" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" ALTER COLUMN "company" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP COLUMN "achievement"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP COLUMN "end_year"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP COLUMN "start_year"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" DROP COLUMN "degree"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "nationality"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "job_title"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD "year" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "location" character varying NOT NULL`,
    );
  }
}
