import { MigrationInterface, QueryRunner } from "typeorm";

export class JobSlug1761798931084 implements MigrationInterface {
    name = 'JobSlug1761798931084'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" ADD CONSTRAINT "UQ_b3d9d63714595af696a73d48e16" UNIQUE ("slug")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" DROP CONSTRAINT "UQ_b3d9d63714595af696a73d48e16"`);
    }

}
