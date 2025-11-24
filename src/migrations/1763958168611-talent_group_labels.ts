import { MigrationInterface, QueryRunner } from "typeorm";

export class TalentGroupLabels1763958168611 implements MigrationInterface {
    name = 'TalentGroupLabels1763958168611'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_talent_group_labels" ADD "companyId" integer`);
        await queryRunner.query(`ALTER TABLE "company_talent_group_labels" ADD CONSTRAINT "FK_6e7bc98b6c1183fe1ef9ff12a9c" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_talent_group_labels" DROP CONSTRAINT "FK_6e7bc98b6c1183fe1ef9ff12a9c"`);
        await queryRunner.query(`ALTER TABLE "company_talent_group_labels" DROP COLUMN "companyId"`);
    }

}
