import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyProvinceNullable1739845208864 implements MigrationInterface {
    name = 'AgencyProvinceNullable1739845208864'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "province" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" ALTER COLUMN "province" SET NOT NULL`);
    }

}
