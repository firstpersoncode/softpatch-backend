import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyTest1724083294497 implements MigrationInterface {
    name = 'AgencyTest1724083294497'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "files" ADD "name" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "files" ADD "testId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "age"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "age" integer`);
        await queryRunner.query(`ALTER TABLE "files" ALTER COLUMN "storage" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ALTER COLUMN "link" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ALTER COLUMN "passing_score" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ALTER COLUMN "status" SET DEFAULT 'active'`);
        await queryRunner.query(`ALTER TABLE "files" ADD CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "files" DROP CONSTRAINT "FK_c484beaa2ec777d693cfacfcba3"`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ALTER COLUMN "passing_score" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agency_tests" ALTER COLUMN "link" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "files" ALTER COLUMN "storage" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "age"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "age" character varying`);
        await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "testId"`);
        await queryRunner.query(`ALTER TABLE "files" DROP COLUMN "name"`);
    }

}
