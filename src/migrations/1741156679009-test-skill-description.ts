import { MigrationInterface, QueryRunner } from "typeorm";

export class TestSkillDescription1741156679009 implements MigrationInterface {
    name = 'TestSkillDescription1741156679009'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests" ADD "description" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests" DROP COLUMN "description"`);
    }

}
