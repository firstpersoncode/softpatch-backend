import { MigrationInterface, QueryRunner } from "typeorm";

export class JobSlug1761798166061 implements MigrationInterface {
    name = 'JobSlug1761798166061'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" ALTER COLUMN "slug" SET NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "client_jobs" ALTER COLUMN "slug" DROP NOT NULL`);
    }

}
