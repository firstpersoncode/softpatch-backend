import { MigrationInterface, QueryRunner } from 'typeorm';

export class RegisteredColumn1710929511079 implements MigrationInterface {
  name = 'RegisteredColumn1710929511079';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "registered" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "registered" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "registered" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "registered"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "registered"`);
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "registered"`,
    );
  }
}
