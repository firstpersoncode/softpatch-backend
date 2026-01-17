import { MigrationInterface, QueryRunner } from "typeorm";

export class Indexes1768665759071 implements MigrationInterface {
    name = 'Indexes1768665759071'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_notes_candidate_type"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_notes_created_at"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_notes_candidate_type_created"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_schedules_start_date"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_schedules_end_date"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_schedules_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_schedules_candidate_id"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_candidate_schedules_dates_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_opening_candidates_pipeline_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_opening_candidates_pipeline_id"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_opening_candidates_status"`);
        await queryRunner.query(`CREATE INDEX "IDX_08532f8095192b5f564ff78cbf" ON "talent_experiences" ("talentId") `);
        await queryRunner.query(`CREATE INDEX "IDX_bbad494a979c2bb1a40d345fd5" ON "talent_projects" ("talentId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c906bbf30e3f5fc58ba720121b" ON "talent_skills" ("talentId") `);
        await queryRunner.query(`CREATE INDEX "IDX_5b91671188ba3116acdcef1ca2" ON "talent_resumes" ("talentId") `);
        await queryRunner.query(`CREATE INDEX "IDX_4e349b26d238ff0be84113be9e" ON "opening_candidate_notes" ("candidateId") `);
        await queryRunner.query(`CREATE INDEX "IDX_1fa5f70f59b4d19460eb71ac6d" ON "opening_candidate_notes" ("candidateId", "type", "created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_d728fc33c641567de4e7f5cbed" ON "opening_candidate_schedules" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_cd7421e5ae9b50dad167e1f565" ON "opening_candidate_schedules" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_b0ca18b1100d36a4a0a572b57e" ON "opening_candidate_schedules" ("start_date", "end_date") `);
        await queryRunner.query(`CREATE INDEX "IDX_27d48fd04834a58154f51a363f" ON "opening_candidate_schedules" ("candidateId") `);
        await queryRunner.query(`CREATE INDEX "IDX_6b5a0da8e656a437a7f369bd1c" ON "opening_candidates" ("pipelineId") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_6b5a0da8e656a437a7f369bd1c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_27d48fd04834a58154f51a363f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b0ca18b1100d36a4a0a572b57e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cd7421e5ae9b50dad167e1f565"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d728fc33c641567de4e7f5cbed"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1fa5f70f59b4d19460eb71ac6d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4e349b26d238ff0be84113be9e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5b91671188ba3116acdcef1ca2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c906bbf30e3f5fc58ba720121b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bbad494a979c2bb1a40d345fd5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_08532f8095192b5f564ff78cbf"`);
        await queryRunner.query(`CREATE INDEX "idx_opening_candidates_status" ON "opening_candidates" ("status") `);
        await queryRunner.query(`CREATE INDEX "idx_opening_candidates_pipeline_id" ON "opening_candidates" ("pipelineId") `);
        await queryRunner.query(`CREATE INDEX "idx_opening_candidates_pipeline_status" ON "opening_candidates" ("pipelineId", "status") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_schedules_dates_status" ON "opening_candidate_schedules" ("end_date", "start_date", "status") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_schedules_candidate_id" ON "opening_candidate_schedules" ("candidateId") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_schedules_status" ON "opening_candidate_schedules" ("status") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_schedules_end_date" ON "opening_candidate_schedules" ("end_date") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_schedules_start_date" ON "opening_candidate_schedules" ("start_date") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_notes_candidate_type_created" ON "opening_candidate_notes" ("candidateId", "created_at", "type") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_notes_created_at" ON "opening_candidate_notes" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_candidate_notes_candidate_type" ON "opening_candidate_notes" ("candidateId", "type") `);
    }

}
