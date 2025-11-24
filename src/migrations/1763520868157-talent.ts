import { MigrationInterface, QueryRunner } from "typeorm";

export class Talent1763520868157 implements MigrationInterface {
    name = 'Talent1763520868157'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "company_talent_group_labels" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0563f9db549344ef1450a951983" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "company_talent_groups_labels_company_talent_group_labels" ("companyTalentGroupsId" integer NOT NULL, "companyTalentGroupLabelsId" integer NOT NULL, CONSTRAINT "PK_1f642bb178d3f091ef030b7c93a" PRIMARY KEY ("companyTalentGroupsId", "companyTalentGroupLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_16f576e7f6dc554bfa3ca20465" ON "company_talent_groups_labels_company_talent_group_labels" ("companyTalentGroupsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_579d1cae2d87c309f88862630b" ON "company_talent_groups_labels_company_talent_group_labels" ("companyTalentGroupLabelsId") `);
        await queryRunner.query(`ALTER TABLE "company_talent_groups_labels_company_talent_group_labels" ADD CONSTRAINT "FK_16f576e7f6dc554bfa3ca20465a" FOREIGN KEY ("companyTalentGroupsId") REFERENCES "company_talent_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "company_talent_groups_labels_company_talent_group_labels" ADD CONSTRAINT "FK_579d1cae2d87c309f88862630ba" FOREIGN KEY ("companyTalentGroupLabelsId") REFERENCES "company_talent_group_labels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_talent_groups_labels_company_talent_group_labels" DROP CONSTRAINT "FK_579d1cae2d87c309f88862630ba"`);
        await queryRunner.query(`ALTER TABLE "company_talent_groups_labels_company_talent_group_labels" DROP CONSTRAINT "FK_16f576e7f6dc554bfa3ca20465a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_579d1cae2d87c309f88862630b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_16f576e7f6dc554bfa3ca20465"`);
        await queryRunner.query(`DROP TABLE "company_talent_groups_labels_company_talent_group_labels"`);
        await queryRunner.query(`DROP TABLE "company_talent_group_labels"`);
    }

}
