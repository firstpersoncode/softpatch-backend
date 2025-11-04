import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobSlugNonnull1762234747832 implements MigrationInterface {
  name = 'JobSlugNonnull1762234747832';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ALTER COLUMN "slug" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ALTER COLUMN "slug" DROP NOT NULL`,
    );
  }
}
