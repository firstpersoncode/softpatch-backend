import { MigrationInterface, QueryRunner } from "typeorm";

export class Token1765013000731 implements MigrationInterface {
    name = 'Token1765013000731'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "value"`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "access_token" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "access_token"`);
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "value" character varying`);
    }

}
