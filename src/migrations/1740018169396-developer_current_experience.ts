import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperCurrentExperience1740018169396 implements MigrationInterface {
    name = 'DeveloperCurrentExperience1740018169396'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_experiences" ADD "is_current" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_experiences" DROP COLUMN "is_current"`);
    }

}
