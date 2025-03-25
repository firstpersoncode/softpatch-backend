import { MigrationInterface, QueryRunner } from 'typeorm';

export class DobFieldType1742644706272 implements MigrationInterface {
  name = 'DobFieldType1742644706272';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "dob"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "dob" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "dob"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "dob" TIMESTAMP`,
    );
  }
}
