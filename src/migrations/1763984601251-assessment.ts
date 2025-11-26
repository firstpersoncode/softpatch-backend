import { MigrationInterface, QueryRunner } from "typeorm";

export class Assessment1763984601251 implements MigrationInterface {
    name = 'Assessment1763984601251'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "assessment_labels" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "companyId" integer, CONSTRAINT "PK_46fc86cd16c765d7f8534c380d1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "assessment_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "assessmentId" integer, CONSTRAINT "PK_119d8bee2e7bd79fd6948b47b2f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "assessments_labels_assessment_labels" ("assessmentsId" integer NOT NULL, "assessmentLabelsId" integer NOT NULL, CONSTRAINT "PK_0896836e3a9ad89608c0313f9ed" PRIMARY KEY ("assessmentsId", "assessmentLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_97151d761fc870030caea756fe" ON "assessments_labels_assessment_labels" ("assessmentsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_5512916856889de84475993853" ON "assessments_labels_assessment_labels" ("assessmentLabelsId") `);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "type" character varying NOT NULL DEFAULT 'default'`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" ADD CONSTRAINT "FK_403d85244eb864f76894fde8679" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessment_files" ADD CONSTRAINT "FK_fc092ce44e7a573ecc5c2bb4968" FOREIGN KEY ("assessmentId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_assessment_labels" ADD CONSTRAINT "FK_97151d761fc870030caea756fe2" FOREIGN KEY ("assessmentsId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_assessment_labels" ADD CONSTRAINT "FK_5512916856889de84475993853f" FOREIGN KEY ("assessmentLabelsId") REFERENCES "assessment_labels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments_labels_assessment_labels" DROP CONSTRAINT "FK_5512916856889de84475993853f"`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_assessment_labels" DROP CONSTRAINT "FK_97151d761fc870030caea756fe2"`);
        await queryRunner.query(`ALTER TABLE "assessment_files" DROP CONSTRAINT "FK_fc092ce44e7a573ecc5c2bb4968"`);
        await queryRunner.query(`ALTER TABLE "assessment_labels" DROP CONSTRAINT "FK_403d85244eb864f76894fde8679"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "type"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5512916856889de84475993853"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_97151d761fc870030caea756fe"`);
        await queryRunner.query(`DROP TABLE "assessments_labels_assessment_labels"`);
        await queryRunner.query(`DROP TABLE "assessment_files"`);
        await queryRunner.query(`DROP TABLE "assessment_labels"`);
    }

}
