import { MigrationInterface, QueryRunner } from "typeorm";

export class Assessments1764043238281 implements MigrationInterface {
    name = 'Assessments1764043238281'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessment_labels" DROP CONSTRAINT "FK_403d85244eb864f76894fde8679"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP CONSTRAINT "FK_7c066e59ed84832a8dbc8efda56"`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" RENAME COLUMN "companyId" TO "recruiterId"`);
        await queryRunner.query(`ALTER TABLE "assessments" RENAME COLUMN "companyId" TO "recruiterId"`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" ADD CONSTRAINT "FK_88d181278e5be427ab94cf90c2c" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD CONSTRAINT "FK_fcef8974efa030ed9de93164454" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments" DROP CONSTRAINT "FK_fcef8974efa030ed9de93164454"`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" DROP CONSTRAINT "FK_88d181278e5be427ab94cf90c2c"`);
        await queryRunner.query(`ALTER TABLE "assessments" RENAME COLUMN "recruiterId" TO "companyId"`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" RENAME COLUMN "recruiterId" TO "companyId"`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD CONSTRAINT "FK_7c066e59ed84832a8dbc8efda56" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" ADD CONSTRAINT "FK_403d85244eb864f76894fde8679" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
