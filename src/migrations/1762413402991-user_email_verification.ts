import { MigrationInterface, QueryRunner } from "typeorm";

export class UserEmailVerification1762413402991 implements MigrationInterface {
    name = 'UserEmailVerification1762413402991'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "email_verified" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "email_verified"`);
    }

}
