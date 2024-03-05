import { MigrationInterface, QueryRunner } from 'typeorm';

export class DeveloperFields1709660155341 implements MigrationInterface {
  name = 'DeveloperFields1709660155341';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "years_of_experience" integer NOT NULL DEFAULT(0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "location" character varying NOT NULL DEFAULT('test')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "location"`);
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "years_of_experience"`,
    );
  }
}
