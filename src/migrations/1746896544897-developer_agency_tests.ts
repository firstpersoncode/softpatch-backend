import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperAgencyTests1746896544897 implements MigrationInterface {
    name = 'DeveloperAgencyTests1746896544897'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_2978a699241796d06062b347f0b"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_2978a699241796d06062b347f0b" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_2978a699241796d06062b347f0b"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE SET NULL ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_2978a699241796d06062b347f0b" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
