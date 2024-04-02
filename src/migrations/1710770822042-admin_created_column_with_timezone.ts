import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCreatedColumnWithTimezone1710770822042
  implements MigrationInterface
{
  name = 'AdminCreatedColumnWithTimezone1710770822042';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
  }
}
