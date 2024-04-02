import { MigrationInterface, QueryRunner } from 'typeorm';

export class RegisteredAt1712097162411 implements MigrationInterface {
  name = 'RegisteredAt1712097162411';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" RENAME COLUMN "registered" TO "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" RENAME COLUMN "registered" TO "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" RENAME COLUMN "registered" TO "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "registered_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "registered_at" TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "registered_at"`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "registered_at" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "registered_at"`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "registered_at" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "registered_at" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "registered_at" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" RENAME COLUMN "registered_at" TO "registered"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" RENAME COLUMN "registered_at" TO "registered"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" RENAME COLUMN "registered_at" TO "registered"`,
    );
  }
}
