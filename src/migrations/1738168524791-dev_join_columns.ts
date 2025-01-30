import { MigrationInterface, QueryRunner } from 'typeorm';

export class DevJoinColumns1738168524791 implements MigrationInterface {
  name = 'DevJoinColumns1738168524791';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "developerId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD CONSTRAINT "UQ_eec0bdaa4ac083e8cd86d5302e6" UNIQUE ("developerId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD CONSTRAINT "FK_eec0bdaa4ac083e8cd86d5302e6" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP CONSTRAINT "FK_eec0bdaa4ac083e8cd86d5302e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP CONSTRAINT "UQ_eec0bdaa4ac083e8cd86d5302e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "developerId"`,
    );
  }
}
