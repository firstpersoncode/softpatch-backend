import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyTestDevelopers1741282789665 implements MigrationInterface {
    name = 'AgencyTestDevelopers1741282789665'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "agency_tests_developers_developers" ("agencyTestsId" integer NOT NULL, "developersId" integer NOT NULL, CONSTRAINT "PK_6a62ea2c744bc849d5e493d7e12" PRIMARY KEY ("agencyTestsId", "developersId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_cb538e1741fd5f17aefc5d5a24" ON "agency_tests_developers_developers" ("agencyTestsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_2978a699241796d06062b347f0" ON "agency_tests_developers_developers" ("developersId") `);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_2978a699241796d06062b347f0b" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_2978a699241796d06062b347f0b"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2978a699241796d06062b347f0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cb538e1741fd5f17aefc5d5a24"`);
        await queryRunner.query(`DROP TABLE "agency_tests_developers_developers"`);
    }

}
