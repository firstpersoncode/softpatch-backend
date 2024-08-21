import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyTest1724219057160 implements MigrationInterface {
    name = 'AgencyTest1724219057160'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_test_files" RENAME COLUMN "storage" TO "location"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_test_files" RENAME COLUMN "location" TO "storage"`);
    }

}
