import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserActiveDefaultValue1709779027358 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "active" SET DEFAULT TRUE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "active" SET DEFAULT FALSE`,
    );
  }
}
