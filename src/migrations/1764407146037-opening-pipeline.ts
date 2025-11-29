import { MigrationInterface, QueryRunner } from "typeorm";

export class OpeningPipeline1764407146037 implements MigrationInterface {
    name = 'OpeningPipeline1764407146037'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "opening_candidate_labels" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "pipelineId" integer, CONSTRAINT "PK_135fa8baf964d41b6e95f0a05fc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_candidate_assessments" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "assessmentId" integer, "scheduleId" integer, CONSTRAINT "REL_c68170deb3422891eb951463fd" UNIQUE ("assessmentId"), CONSTRAINT "REL_ff1542c9d3043256f806fa30dd" UNIQUE ("scheduleId"), CONSTRAINT "PK_a2bf1cd210c21ab897bf314d467" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_candidates_labels_opening_candidate_labels" ("openingCandidatesId" integer NOT NULL, "openingCandidateLabelsId" integer NOT NULL, CONSTRAINT "PK_650f95562828be85d06fda4f9ea" PRIMARY KEY ("openingCandidatesId", "openingCandidateLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7f8b094a35b3a0ef03002cb313" ON "opening_candidates_labels_opening_candidate_labels" ("openingCandidatesId") `);
        await queryRunner.query(`CREATE INDEX "IDX_6898895f7fdec1a271037bc9a0" ON "opening_candidates_labels_opening_candidate_labels" ("openingCandidateLabelsId") `);
        await queryRunner.query(`ALTER TABLE "opening_candidates" ADD "self_apply" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_labels" ADD CONSTRAINT "FK_2fc4addc3bb8bfa5f3e07fa9f7f" FOREIGN KEY ("pipelineId") REFERENCES "opening_pipelines"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_assessments" ADD CONSTRAINT "FK_c68170deb3422891eb951463fdb" FOREIGN KEY ("assessmentId") REFERENCES "assessments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_assessments" ADD CONSTRAINT "FK_ff1542c9d3043256f806fa30dd3" FOREIGN KEY ("scheduleId") REFERENCES "opening_candidate_schedules"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_opening_candidate_labels" ADD CONSTRAINT "FK_7f8b094a35b3a0ef03002cb3134" FOREIGN KEY ("openingCandidatesId") REFERENCES "opening_candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_opening_candidate_labels" ADD CONSTRAINT "FK_6898895f7fdec1a271037bc9a0e" FOREIGN KEY ("openingCandidateLabelsId") REFERENCES "opening_candidate_labels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_opening_candidate_labels" DROP CONSTRAINT "FK_6898895f7fdec1a271037bc9a0e"`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_opening_candidate_labels" DROP CONSTRAINT "FK_7f8b094a35b3a0ef03002cb3134"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_assessments" DROP CONSTRAINT "FK_ff1542c9d3043256f806fa30dd3"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_assessments" DROP CONSTRAINT "FK_c68170deb3422891eb951463fdb"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_labels" DROP CONSTRAINT "FK_2fc4addc3bb8bfa5f3e07fa9f7f"`);
        await queryRunner.query(`ALTER TABLE "opening_candidates" DROP COLUMN "self_apply"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6898895f7fdec1a271037bc9a0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7f8b094a35b3a0ef03002cb313"`);
        await queryRunner.query(`DROP TABLE "opening_candidates_labels_opening_candidate_labels"`);
        await queryRunner.query(`DROP TABLE "opening_candidate_assessments"`);
        await queryRunner.query(`DROP TABLE "opening_candidate_labels"`);
    }

}
