import { MigrationInterface, QueryRunner } from 'typeorm';

export class IsCurrentMap1742921146692 implements MigrationInterface {
  name = 'IsCurrentMap1742921146692';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ALTER COLUMN "end_year" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ALTER COLUMN "end_year" SET NOT NULL`,
    );
  }
}
