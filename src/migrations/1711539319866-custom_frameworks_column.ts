import { MigrationInterface, QueryRunner } from 'typeorm';

export class CustomFrameworksColumn1711539319866 implements MigrationInterface {
  name = 'CustomFrameworksColumn1711539319866';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD "custom_frameworks" jsonb array NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP COLUMN "custom_frameworks"`,
    );
  }
}
