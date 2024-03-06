import { MigrationInterface, QueryRunner } from 'typeorm';

export class DeveloperSettingFields1709749476088 implements MigrationInterface {
  name = 'DeveloperSettingFields1709749476088';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "visibility" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "preferences" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "phonenumber" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "linkedin" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "linkedin"`);
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "phonenumber"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "preferences"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "visibility"`,
    );
  }
}
