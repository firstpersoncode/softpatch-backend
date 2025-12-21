import { MigrationInterface, QueryRunner } from "typeorm";

export class UserInvited1766229261237 implements MigrationInterface {
    name = 'UserInvited1766229261237'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "invited" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "invited"`);
    }

}
