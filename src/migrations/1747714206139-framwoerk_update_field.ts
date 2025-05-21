import { MigrationInterface, QueryRunner } from "typeorm";

export class FramwoerkUpdateField1747714206139 implements MigrationInterface {
    name = 'FramwoerkUpdateField1747714206139'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "frameworks" ADD "updated_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "frameworks" DROP COLUMN "updated_at"`);
    }

}
