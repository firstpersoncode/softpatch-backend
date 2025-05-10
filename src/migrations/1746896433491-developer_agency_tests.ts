import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperAgencyTests1746896433491 implements MigrationInterface {
    name = 'DeveloperAgencyTests1746896433491'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_2978a699241796d06062b347f0b"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_2978a699241796d06062b347f0b" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_2978a699241796d06062b347f0b"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_2978a699241796d06062b347f0b" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
