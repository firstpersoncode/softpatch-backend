import { MigrationInterface, QueryRunner } from "typeorm";

export class Nullable1764564097702 implements MigrationInterface {
    name = 'Nullable1764564097702'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "talent_experiences" ALTER COLUMN "start_year" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "talent_projects" ALTER COLUMN "start_year" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_projects" ALTER COLUMN "start_year" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "talent_experiences" ALTER COLUMN "start_year" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "updated_at"`);
    }

}
