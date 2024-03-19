import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatedColumnWithTimezone1710771768348
  implements MigrationInterface
{
  name = 'CreatedColumnWithTimezone1710771768348';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
  }
}
