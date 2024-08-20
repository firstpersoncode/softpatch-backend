import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyTest1724157695875 implements MigrationInterface {
  name = 'AgencyTest1724157695875';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "files" DROP CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3"`,
    );
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "testId"`);
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "name"`);
    await queryRunner.query(
      `ALTER TABLE "files" ADD "name" character varying NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "files" ADD "testId" integer`);
    await queryRunner.query(
      `ALTER TABLE "files" ALTER COLUMN "storage" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "files" ADD CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "files" DROP CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "files" ALTER COLUMN "storage" DROP NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "testId"`);
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "name"`);
    await queryRunner.query(
      `ALTER TABLE "files" ADD "name" character varying NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "files" ADD "testId" integer`);
    await queryRunner.query(
      `ALTER TABLE "files" ADD CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
