import { MigrationInterface, QueryRunner } from 'typeorm';

export class RegisteredAt1712097528084 implements MigrationInterface {
  name = 'RegisteredAt1712097528084';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "registered_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "registered_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "registered_at"`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "registered_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "registered_at"`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "registered_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "registered_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "registered_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "registered_at" TIMESTAMP`,
    );
  }
}
