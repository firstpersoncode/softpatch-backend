import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveDefaultValue1709660384402 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" ALTER COLUMN "years_of_experience" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers"  ALTER COLUMN "location" DROP DEFAULT`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" ALTER COLUMN "location" DEFAULT(0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ALTER COLUMN "years_of_experience" DEFAULT('test')`,
    );
  }
}
