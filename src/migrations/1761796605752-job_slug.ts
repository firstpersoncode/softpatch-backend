import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobSlug1761796605752 implements MigrationInterface {
  name = 'JobSlug1761796605752';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ADD "slug" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "slug"`);
  }
}
