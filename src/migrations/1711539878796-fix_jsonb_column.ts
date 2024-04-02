import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixJsonbColumn1711539878796 implements MigrationInterface {
  name = 'FixJsonbColumn1711539878796';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP COLUMN "custom_frameworks"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD "custom_frameworks" jsonb NOT NULL DEFAULT '[]'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP COLUMN "custom_frameworks"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD "custom_frameworks" jsonb array NOT NULL`,
    );
  }
}
