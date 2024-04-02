import { MigrationInterface, QueryRunner } from 'typeorm';

export class NullableProfiles1711934236989 implements MigrationInterface {
  name = 'NullableProfiles1711934236989';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "name" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "age" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "country" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "job_title" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "years_of_experience" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "nationality" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "nationality" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "years_of_experience" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "job_title" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "country" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "age" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ALTER COLUMN "name" SET NOT NULL`,
    );
  }
}
