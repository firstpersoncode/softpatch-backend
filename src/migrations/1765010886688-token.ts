import { MigrationInterface, QueryRunner } from "typeorm";

export class Token1765010886688 implements MigrationInterface {
    name = 'Token1765010886688'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "ownerRef"`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "provider" character varying`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "refresh_token" character varying`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "state" jsonb NOT NULL DEFAULT '{}'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "state"`);
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "refresh_token"`);
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "provider"`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "ownerRef" integer`);
    }

}
