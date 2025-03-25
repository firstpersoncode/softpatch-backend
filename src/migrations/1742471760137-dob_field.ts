import { MigrationInterface, QueryRunner } from 'typeorm';

export class DobField1742471760137 implements MigrationInterface {
  name = 'DobField1742471760137';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "dob" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "dob"`,
    );
  }
}
