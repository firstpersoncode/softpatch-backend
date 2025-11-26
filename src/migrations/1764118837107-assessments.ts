import { MigrationInterface, QueryRunner } from "typeorm";

export class Assessments1764118837107 implements MigrationInterface {
    name = 'Assessments1764118837107'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "published"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" ADD "published" boolean NOT NULL DEFAULT false`);
    }

}
