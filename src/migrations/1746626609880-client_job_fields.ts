import { MigrationInterface, QueryRunner } from "typeorm";

export class ClientJobFields1746626609880 implements MigrationInterface {
    name = 'ClientJobFields1746626609880'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "job_arrangement" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "salary_currency" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "salary_frequency" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "salary_frequency"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "salary_currency"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "job_arrangement"`);
    }

}
