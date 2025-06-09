import { MigrationInterface, QueryRunner } from "typeorm";

export class LogField1749071846555 implements MigrationInterface {
    name = 'LogField1749071846555'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "logs" jsonb NOT NULL DEFAULT '[]'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "logs"`);
    }

}
