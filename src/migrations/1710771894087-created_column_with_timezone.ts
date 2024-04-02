import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatedColumnWithTimezone1710771894087
  implements MigrationInterface
{
  name = 'CreatedColumnWithTimezone1710771894087';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "files" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "files" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
  }
}
