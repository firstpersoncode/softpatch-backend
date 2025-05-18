import { MigrationInterface, QueryRunner } from "typeorm";

export class FrameworkIcon1747586767555 implements MigrationInterface {
    name = 'FrameworkIcon1747586767555'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "frameworks" ADD "icon" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "frameworks" DROP COLUMN "icon"`);
    }

}
