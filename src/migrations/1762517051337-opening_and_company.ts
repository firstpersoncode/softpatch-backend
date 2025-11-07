import { MigrationInterface, QueryRunner } from "typeorm";

export class OpeningAndCompany1762517051337 implements MigrationInterface {
    name = 'OpeningAndCompany1762517051337'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "recruiter_profiles" ("id" SERIAL NOT NULL, "name" character varying, "title" character varying, "contact_email" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "recruiterId" integer, CONSTRAINT "REL_e08969686be4e72fe263b8a75d" UNIQUE ("recruiterId"), CONSTRAINT "PK_5324ae181a3874c303eb1b5280b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "recruiters" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "REL_13de46128ebcd3acb192f6b4dd" UNIQUE ("userId"), CONSTRAINT "PK_1999e5a8e68fa6c525eed22c970" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "company_members" ("id" SERIAL NOT NULL, "role" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "companyId" integer, "recruiterId" integer, CONSTRAINT "PK_b159163d9222448886158bc5385" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "companies" ("id" SERIAL NOT NULL, "type" character varying, "name" character varying, "website" character varying, "email" character varying, "address" character varying, "country" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "recruiter_schedules" ("id" SERIAL NOT NULL, "start_date" TIMESTAMP WITH TIME ZONE NOT NULL, "end_date" TIMESTAMP WITH TIME ZONE, "slots" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "recruiterId" integer, CONSTRAINT "PK_49b7c9c3f33e9a791b653939d9b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "openings" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "slug" character varying NOT NULL, "description" character varying NOT NULL, "salary_min" integer NOT NULL, "salary_max" integer, "years_of_experience" integer NOT NULL, "location" character varying NOT NULL, "timezone" character varying NOT NULL, "work_setup" character varying NOT NULL, "job_arrangement" character varying NOT NULL, "salary_currency" character varying NOT NULL, "salary_frequency" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "optional_custom_frameworks" jsonb NOT NULL DEFAULT '[]', "companyId" integer, CONSTRAINT "UQ_47b0b8514492f302a03fadfcc74" UNIQUE ("slug"), CONSTRAINT "PK_52465524569a0b0e856a64eb48b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_candidate_note_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "noteId" integer, CONSTRAINT "PK_63c555ea5e66d2d19e49f63155f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_candidate_notes" ("id" SERIAL NOT NULL, "type" character varying NOT NULL DEFAULT 'note', "data" jsonb NOT NULL DEFAULT '{}', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "candidateId" integer, "ownerId" integer, CONSTRAINT "PK_45436f5bed2477a87884ac98840" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_candidates" ("id" SERIAL NOT NULL, "status" character varying NOT NULL DEFAULT 'candidate', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "talentId" integer, "pipelineId" integer, CONSTRAINT "PK_12c1e07ff520ef4c5bf64ab0e16" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_pipelines" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying, "start_date" TIMESTAMP WITH TIME ZONE NOT NULL, "end_date" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "optional_custom_frameworks" jsonb NOT NULL DEFAULT '[]', "openingId" integer, CONSTRAINT "PK_760b5ddda30eb7129c3eb0556d6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "opening_candidate_schedules" ("id" SERIAL NOT NULL, "type" character varying NOT NULL, "start_date" TIMESTAMP WITH TIME ZONE, "end_date" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "recruiterScheduleId" integer, "candidateId" integer, CONSTRAINT "PK_324d66683ff914e4a2539967c07" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "company_talents" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "talentId" integer, "groupId" integer, CONSTRAINT "PK_d9cd3a0580bd0082276ead9ba56" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "company_talent_groups" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "companyId" integer, CONSTRAINT "PK_71f8c8247315430ffddae3b7a7b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "openings_frameworks_frameworks" ("openingsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_81133ddba979fdf78ce96438b7c" PRIMARY KEY ("openingsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b06cc1e8411935644a319be234" ON "openings_frameworks_frameworks" ("openingsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_5489e1aef97c0e59efc10438d3" ON "openings_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`CREATE TABLE "openings_optional_frameworks_frameworks" ("openingsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_e8b4684d5181597c7b44ecd94ab" PRIMARY KEY ("openingsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b6a8357130ed8e8592b400f80f" ON "openings_optional_frameworks_frameworks" ("openingsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_2a3c5d6f78473f18521bd869c2" ON "openings_optional_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`CREATE TABLE "opening_pipelines_optional_frameworks_frameworks" ("openingPipelinesId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_e12ca71fa73b3825fe537bdd3cc" PRIMARY KEY ("openingPipelinesId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ffc70c67704fcb67cd0ab50482" ON "opening_pipelines_optional_frameworks_frameworks" ("openingPipelinesId") `);
        await queryRunner.query(`CREATE INDEX "IDX_a4f831f5cab38cb5303f0fce7d" ON "opening_pipelines_optional_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "years_of_experience"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "job_title"`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "companyId" integer`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "title" character varying`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" ADD CONSTRAINT "FK_e08969686be4e72fe263b8a75d2" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiters" ADD CONSTRAINT "FK_13de46128ebcd3acb192f6b4dd9" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_members" ADD CONSTRAINT "FK_ee30e433648d2a45dfd38cfb366" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_members" ADD CONSTRAINT "FK_b8121bed93cb494a4a903686dbb" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD CONSTRAINT "FK_7c066e59ed84832a8dbc8efda56" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiter_schedules" ADD CONSTRAINT "FK_c019d48a7b8f921b119cfd200ff" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "openings" ADD CONSTRAINT "FK_ff6f5ba9307394593b3afa6ad60" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_note_files" ADD CONSTRAINT "FK_3aaca24044cb2f0d319a1ffc934" FOREIGN KEY ("noteId") REFERENCES "opening_candidate_notes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_notes" ADD CONSTRAINT "FK_4e349b26d238ff0be84113be9e6" FOREIGN KEY ("candidateId") REFERENCES "opening_candidates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_notes" ADD CONSTRAINT "FK_1c88c6db51f070e204ab36c1e74" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidates" ADD CONSTRAINT "FK_b27018343e3b4ba0dab6fa923c4" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidates" ADD CONSTRAINT "FK_6b5a0da8e656a437a7f369bd1c7" FOREIGN KEY ("pipelineId") REFERENCES "opening_pipelines"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD CONSTRAINT "FK_aad6e5a06fd2d471c31a8458e14" FOREIGN KEY ("openingId") REFERENCES "openings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD CONSTRAINT "FK_6dbb10bd22ef7c66d3516dc8fe3" FOREIGN KEY ("recruiterScheduleId") REFERENCES "recruiter_schedules"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" ADD CONSTRAINT "FK_27d48fd04834a58154f51a363ff" FOREIGN KEY ("candidateId") REFERENCES "opening_candidates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_talents" ADD CONSTRAINT "FK_0f641199820bcff4eddeaf2f2f2" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_talents" ADD CONSTRAINT "FK_e4b9f9cd9843c4fa69bf255707e" FOREIGN KEY ("groupId") REFERENCES "company_talent_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_talent_groups" ADD CONSTRAINT "FK_a0378b7b7c3fcdd34a9d27fe352" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "openings_frameworks_frameworks" ADD CONSTRAINT "FK_b06cc1e8411935644a319be2346" FOREIGN KEY ("openingsId") REFERENCES "openings"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "openings_frameworks_frameworks" ADD CONSTRAINT "FK_5489e1aef97c0e59efc10438d39" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "openings_optional_frameworks_frameworks" ADD CONSTRAINT "FK_b6a8357130ed8e8592b400f80f6" FOREIGN KEY ("openingsId") REFERENCES "openings"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "openings_optional_frameworks_frameworks" ADD CONSTRAINT "FK_2a3c5d6f78473f18521bd869c23" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines_optional_frameworks_frameworks" ADD CONSTRAINT "FK_ffc70c67704fcb67cd0ab504824" FOREIGN KEY ("openingPipelinesId") REFERENCES "opening_pipelines"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines_optional_frameworks_frameworks" ADD CONSTRAINT "FK_a4f831f5cab38cb5303f0fce7d2" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_pipelines_optional_frameworks_frameworks" DROP CONSTRAINT "FK_a4f831f5cab38cb5303f0fce7d2"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines_optional_frameworks_frameworks" DROP CONSTRAINT "FK_ffc70c67704fcb67cd0ab504824"`);
        await queryRunner.query(`ALTER TABLE "openings_optional_frameworks_frameworks" DROP CONSTRAINT "FK_2a3c5d6f78473f18521bd869c23"`);
        await queryRunner.query(`ALTER TABLE "openings_optional_frameworks_frameworks" DROP CONSTRAINT "FK_b6a8357130ed8e8592b400f80f6"`);
        await queryRunner.query(`ALTER TABLE "openings_frameworks_frameworks" DROP CONSTRAINT "FK_5489e1aef97c0e59efc10438d39"`);
        await queryRunner.query(`ALTER TABLE "openings_frameworks_frameworks" DROP CONSTRAINT "FK_b06cc1e8411935644a319be2346"`);
        await queryRunner.query(`ALTER TABLE "company_talent_groups" DROP CONSTRAINT "FK_a0378b7b7c3fcdd34a9d27fe352"`);
        await queryRunner.query(`ALTER TABLE "company_talents" DROP CONSTRAINT "FK_e4b9f9cd9843c4fa69bf255707e"`);
        await queryRunner.query(`ALTER TABLE "company_talents" DROP CONSTRAINT "FK_0f641199820bcff4eddeaf2f2f2"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP CONSTRAINT "FK_27d48fd04834a58154f51a363ff"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_schedules" DROP CONSTRAINT "FK_6dbb10bd22ef7c66d3516dc8fe3"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP CONSTRAINT "FK_aad6e5a06fd2d471c31a8458e14"`);
        await queryRunner.query(`ALTER TABLE "opening_candidates" DROP CONSTRAINT "FK_6b5a0da8e656a437a7f369bd1c7"`);
        await queryRunner.query(`ALTER TABLE "opening_candidates" DROP CONSTRAINT "FK_b27018343e3b4ba0dab6fa923c4"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_notes" DROP CONSTRAINT "FK_1c88c6db51f070e204ab36c1e74"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_notes" DROP CONSTRAINT "FK_4e349b26d238ff0be84113be9e6"`);
        await queryRunner.query(`ALTER TABLE "opening_candidate_note_files" DROP CONSTRAINT "FK_3aaca24044cb2f0d319a1ffc934"`);
        await queryRunner.query(`ALTER TABLE "openings" DROP CONSTRAINT "FK_ff6f5ba9307394593b3afa6ad60"`);
        await queryRunner.query(`ALTER TABLE "recruiter_schedules" DROP CONSTRAINT "FK_c019d48a7b8f921b119cfd200ff"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP CONSTRAINT "FK_7c066e59ed84832a8dbc8efda56"`);
        await queryRunner.query(`ALTER TABLE "company_members" DROP CONSTRAINT "FK_b8121bed93cb494a4a903686dbb"`);
        await queryRunner.query(`ALTER TABLE "company_members" DROP CONSTRAINT "FK_ee30e433648d2a45dfd38cfb366"`);
        await queryRunner.query(`ALTER TABLE "recruiters" DROP CONSTRAINT "FK_13de46128ebcd3acb192f6b4dd9"`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" DROP CONSTRAINT "FK_e08969686be4e72fe263b8a75d2"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "title"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "companyId"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "job_title" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "years_of_experience" integer`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a4f831f5cab38cb5303f0fce7d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ffc70c67704fcb67cd0ab50482"`);
        await queryRunner.query(`DROP TABLE "opening_pipelines_optional_frameworks_frameworks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2a3c5d6f78473f18521bd869c2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b6a8357130ed8e8592b400f80f"`);
        await queryRunner.query(`DROP TABLE "openings_optional_frameworks_frameworks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5489e1aef97c0e59efc10438d3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b06cc1e8411935644a319be234"`);
        await queryRunner.query(`DROP TABLE "openings_frameworks_frameworks"`);
        await queryRunner.query(`DROP TABLE "company_talent_groups"`);
        await queryRunner.query(`DROP TABLE "company_talents"`);
        await queryRunner.query(`DROP TABLE "opening_candidate_schedules"`);
        await queryRunner.query(`DROP TABLE "opening_pipelines"`);
        await queryRunner.query(`DROP TABLE "opening_candidates"`);
        await queryRunner.query(`DROP TABLE "opening_candidate_notes"`);
        await queryRunner.query(`DROP TABLE "opening_candidate_note_files"`);
        await queryRunner.query(`DROP TABLE "openings"`);
        await queryRunner.query(`DROP TABLE "recruiter_schedules"`);
        await queryRunner.query(`DROP TABLE "companies"`);
        await queryRunner.query(`DROP TABLE "company_members"`);
        await queryRunner.query(`DROP TABLE "recruiters"`);
        await queryRunner.query(`DROP TABLE "recruiter_profiles"`);
    }

}
