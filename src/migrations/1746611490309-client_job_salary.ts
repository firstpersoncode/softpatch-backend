import { MigrationInterface, QueryRunner } from "typeorm";

export class ClientJobSalary1746611490309 implements MigrationInterface {
    name = 'ClientJobSalary1746611490309'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "salary_min"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "salary_min" integer`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "salary_max"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "salary_max" integer`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "salary_max"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "salary_max" character varying`);
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP COLUMN "salary_min"`);
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD "salary_min" character varying`);
    }

}
