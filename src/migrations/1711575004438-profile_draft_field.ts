import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProfileDraftField1711575004438 implements MigrationInterface {
  name = 'ProfileDraftField1711575004438';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "draft" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "draft"`,
    );
  }
}
