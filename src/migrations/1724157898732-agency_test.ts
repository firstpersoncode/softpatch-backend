import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyTest1724157898732 implements MigrationInterface {
  name = 'AgencyTest1724157898732';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "files" DROP CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3"`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_test_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "storage" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "testId" integer, CONSTRAINT "PK_5e20d39a12d751568b3d02bd280" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "testId"`);
    await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "name"`);
    await queryRunner.query(
      `ALTER TABLE "agency_test_files" ADD CONSTRAINT "FK_eb24b8495ffefe765fc07f30fea" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_test_files" DROP CONSTRAINT "FK_eb24b8495ffefe765fc07f30fea"`,
    );
    await queryRunner.query(
      `ALTER TABLE "files" ADD "name" character varying NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "files" ADD "testId" integer`);
    await queryRunner.query(`DROP TABLE "agency_test_files"`);
    await queryRunner.query(
      `ALTER TABLE "files" ADD CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
