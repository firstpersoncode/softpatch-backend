import { MigrationInterface, QueryRunner } from 'typeorm';

export class Initial1753632775020 implements MigrationInterface {
  name = 'Initial1753632775020';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auths" ("id" SERIAL NOT NULL, "code" character varying, "state" character varying NOT NULL, "provider" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "requested_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_22fc0631a651972ddc9c5a31090" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "signed_at" TIMESTAMP WITH TIME ZONE, "authId" integer, "userId" integer, CONSTRAINT "REL_9d9b039cb147f4917ea78bd748" UNIQUE ("authId"), CONSTRAINT "REL_57de40bc620f456c7311aa3a1e" UNIQUE ("userId"), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "payload" jsonb NOT NULL, "send_at" TIMESTAMP, "read_at" TIMESTAMP, "types" character varying DEFAULT 'APP', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying NOT NULL, "password" character varying NOT NULL, "active" boolean NOT NULL DEFAULT true, "entity_role" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "registered_at" TIMESTAMP WITH TIME ZONE, "last_login_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "frameworks" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying, "icon" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, CONSTRAINT "PK_23e178ce62668c9ce2036b7a3c2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skill_test_task_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "skillTestTaskId" integer, CONSTRAINT "PK_2b4e0c46abd56dbd022a76a354f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skill_tests" ("id" SERIAL NOT NULL, "published" boolean NOT NULL DEFAULT false, "title" character varying NOT NULL, "description" character varying NOT NULL, "level" character varying NOT NULL DEFAULT 'Intermediate', "min_score" integer, "duration_minutes" integer, "duration_hours" integer, "duration_days" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, CONSTRAINT "PK_889b24879870717af586e381c13" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skill_test_task_questions" ("id" SERIAL NOT NULL, "index" integer NOT NULL DEFAULT '0', "type" character varying NOT NULL, "description" character varying NOT NULL, "options" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "skillTestTaskId" integer, CONSTRAINT "PK_eea5af44cd0268eb7065e40f7c1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skill_test_tasks" ("id" SERIAL NOT NULL, "index" integer NOT NULL DEFAULT '0', "name" character varying NOT NULL, "description" character varying NOT NULL, "points" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "skillTestId" integer, CONSTRAINT "PK_2a1470c38eaa7b264d5ded796c7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_profiles" ("id" SERIAL NOT NULL, "name" character varying, "age" integer, "dob" TIMESTAMP WITH TIME ZONE, "country" character varying, "job_title" character varying, "years_of_experience" integer, "nationality" character varying, "phonenumber" character varying, "linkedin" character varying, "about" character varying, "draft" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a8b7a6b3d2105ea3dc2c706f278" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_educations" ("id" SERIAL NOT NULL, "degree" character varying NOT NULL, "name" character varying NOT NULL, "start_year" character varying NOT NULL, "end_year" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_d556eab6efd71232e246ef165b6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_certifications" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "company" character varying, "year" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_aecddac3e3f16da1700d6fe261f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_experiences" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "company" character varying NOT NULL, "start_year" character varying NOT NULL, "end_year" character varying, "is_current" boolean NOT NULL DEFAULT false, "achievement" character varying, "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_4ce13ce97ac7280c436e4d3fbc5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_projects" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "developerId" integer, CONSTRAINT "PK_0e6920c3506640dc62bc2cb18b1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_skill_history" ("id" SERIAL NOT NULL, "score" integer NOT NULL DEFAULT '0', "status" character varying, "title" character varying NOT NULL, "level" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "tasks" jsonb NOT NULL DEFAULT '[]', "logs" jsonb NOT NULL DEFAULT '[]', "skillId" integer, "skillTestId" integer, "developerId" integer, CONSTRAINT "PK_8de59aab50a991c7a402c022d2c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_skills" ("id" SERIAL NOT NULL, "name" character varying, "score" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "frameworkId" integer, "developerId" integer, CONSTRAINT "PK_d494dc22bd1fc7f8102a7a60690" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_profiles" ("id" SERIAL NOT NULL, "contact_name" character varying, "contact_email" character varying, "currency" character varying, "company_name" character varying, "company_email" character varying, "address_1" character varying, "address_2" character varying, "city" character varying, "province" character varying, "country" character varying, "zipcode" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e3d8435f2fbb8f2133b4eb29e46" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_profiles" ("id" SERIAL NOT NULL, "name" character varying, "currency" character varying, "company_name" character varying, "company_email" character varying, "company_number" character varying, "company_position" character varying, "company_location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_fc4acd4b04f4a0537e7213f8ddd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "clients" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "userId" integer, CONSTRAINT "REL_4cc48db2edde4703f76fc15ec4" UNIQUE ("profileId"), CONSTRAINT "REL_59c1e5e51addd6ebebf76230b3" UNIQUE ("userId"), CONSTRAINT "PK_f1ab7cf3a5714dbc6bb4e1c28a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_job_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "jobId" integer, CONSTRAINT "PK_dd80d0a47c344a041546cb4f935" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_employments" ("id" SERIAL NOT NULL, "status" character varying, "work_setup" character varying, "job_arrangement" character varying, "start_work_date" TIMESTAMP WITH TIME ZONE, "end_work_date" TIMESTAMP WITH TIME ZONE, "start_work_hours" character varying, "end_work_hours" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, "jobId" integer, CONSTRAINT "PK_d8eddfde2808569f9a9601cf8bb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_jobs" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "description" character varying NOT NULL, "salary_min" integer NOT NULL, "salary_max" integer, "years_of_experience" integer NOT NULL, "location" character varying NOT NULL, "timezone" character varying NOT NULL, "work_setup" character varying NOT NULL, "job_arrangement" character varying NOT NULL, "salary_currency" character varying NOT NULL, "salary_frequency" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE, "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "optional_custom_frameworks" jsonb NOT NULL DEFAULT '[]', "clientId" integer, CONSTRAINT "PK_2b3cf801ee3ba060593224e382e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "pipeline_candidate_statuses" ("id" SERIAL NOT NULL, "status" character varying NOT NULL DEFAULT 'candidate', "message" character varying, "feedback" jsonb NOT NULL DEFAULT '{}', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "ownerId" integer, "candidateId" integer, CONSTRAINT "PK_c0990a114f04e2cd604998ba744" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "pipeline_candidate_note_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "noteId" integer, CONSTRAINT "PK_335f4bf26d7740ae7df59f24e89" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "pipeline_candidate_notes" ("id" SERIAL NOT NULL, "message" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "candidateId" integer, "ownerId" integer, CONSTRAINT "PK_cedcc97210271ce6c574842b9cb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "pipeline_candidates" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "phonenumber" character varying, "pipelineId" integer, "jobId" integer, "developerId" integer, CONSTRAINT "PK_5151336c2986496fc80b5a75579" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "pipelines" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying, "finished" boolean NOT NULL DEFAULT false, "finished_at" TIMESTAMP WITH TIME ZONE, "start_date" TIMESTAMP WITH TIME ZONE NOT NULL, "end_date" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "ownerId" integer, "organizationId" integer, CONSTRAINT "PK_e38ea171cdfad107c1f3db2c036" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_roles" ("id" SERIAL NOT NULL, "role" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "agencyId" integer, CONSTRAINT "PK_58e72b1f3ea7eee80264eb99603" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agencies" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "organizationId" integer, "userId" integer, CONSTRAINT "REL_ae0789a5d97c561f1014d24e88" UNIQUE ("profileId"), CONSTRAINT "REL_814f782253240dddd578be5f99" UNIQUE ("userId"), CONSTRAINT "PK_8ab1f1f53f56c8255b0d7e68b28" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_test_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "testId" integer, CONSTRAINT "PK_07eeab220420adbc5248c56efe0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_tests" ("id" SERIAL NOT NULL, "published" boolean NOT NULL DEFAULT false, "title" character varying NOT NULL, "description" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "urls" jsonb NOT NULL DEFAULT '[]', "organizationId" integer, CONSTRAINT "PK_fd126b2c5164ea8213f4f8ab5c1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying, "website" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "founderId" integer, CONSTRAINT "REL_0f98d561d2be399c4783e475fa" UNIQUE ("founderId"), CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_settings" ("id" SERIAL NOT NULL, "status" character varying, "locations" text array NOT NULL DEFAULT '{}', "work_setups" text array NOT NULL DEFAULT '{}', "job_arrangements" text array NOT NULL DEFAULT '{}', "timezones" text array NOT NULL DEFAULT '{}', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d0213b1f7f9389293cb5ad57d4f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developers" ("id" SERIAL NOT NULL, "zoho_ref" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "settingId" integer, "userId" integer, CONSTRAINT "REL_b1880ebda2d04ac5589bde3c35" UNIQUE ("profileId"), CONSTRAINT "REL_b343de69371ff2e6e211b65d5e" UNIQUE ("settingId"), CONSTRAINT "REL_3cef899df27e32176b17ac7332" UNIQUE ("userId"), CONSTRAINT "PK_247719240b950bd26dec14bdd21" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "schedule_slots" ("id" SERIAL NOT NULL, "start_at" TIMESTAMP WITH TIME ZONE NOT NULL, "end_at" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "scheduleId" integer, "developerId" integer, CONSTRAINT "PK_11236e5138891d4dd3cc8a8b564" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "schedules" ("id" SERIAL NOT NULL, "type" "public"."schedules_type_enum" NOT NULL, "title" character varying NOT NULL, "description" character varying NOT NULL, "start_at" TIMESTAMP WITH TIME ZONE NOT NULL, "end_at" TIMESTAMP WITH TIME ZONE NOT NULL, "available_slots" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "agencyId" integer, "clientId" integer, CONSTRAINT "PK_7e33fc2ea755a5765e3564e66dd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "admins" ("id" SERIAL NOT NULL, "role" character varying NOT NULL DEFAULT 'default', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "userId" integer, CONSTRAINT "REL_ffc67b817cd33c2d1d1399fd7f" UNIQUE ("profileId"), CONSTRAINT "REL_420cf6d31487d2f341b40d52e3" UNIQUE ("userId"), CONSTRAINT "PK_e3b38270c97a854c48d2e80874e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "admin_profiles" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_89c52edc2b9c2178f1acd127f3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skill_tests_frameworks_frameworks" ("skillTestsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_bc969144cdcf81d607eef5c7feb" PRIMARY KEY ("skillTestsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_742724d7a538808cc0dd80193c" ON "skill_tests_frameworks_frameworks" ("skillTestsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1b78c876727c23f85b356509d6" ON "skill_tests_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "skill_tests_tags_frameworks" ("skillTestsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_5666d1511fac1648696c037e8a3" PRIMARY KEY ("skillTestsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ead87b41430e3eea5f381cda52" ON "skill_tests_tags_frameworks" ("skillTestsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4c8c11ec3070a82a2977bfba13" ON "skill_tests_tags_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_experiences_frameworks_frameworks" ("developerExperiencesId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_97cd7cfcfca269fd45edbb9ef3c" PRIMARY KEY ("developerExperiencesId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ef1bbf1756afd5d20f3b3ec1cd" ON "developer_experiences_frameworks_frameworks" ("developerExperiencesId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_12f5e519e9651eae939d050c3c" ON "developer_experiences_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_projects_frameworks_frameworks" ("developerProjectsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_171c922dedb7bea0cbadc604e36" PRIMARY KEY ("developerProjectsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c32f21bff4dbd5038a789c5f20" ON "developer_projects_frameworks_frameworks" ("developerProjectsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8b2c2d0b98deb2e877adb31d7a" ON "developer_projects_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_skill_history_tags_frameworks" ("developerSkillHistoryId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_1465aff24bf2def594449ca2cca" PRIMARY KEY ("developerSkillHistoryId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_40287e3139276496f04607b3b1" ON "developer_skill_history_tags_frameworks" ("developerSkillHistoryId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_12d15420814ccbd4e919746cf9" ON "developer_skill_history_tags_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "client_jobs_frameworks_frameworks" ("clientJobsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_557d1565985ed764ab4dd200444" PRIMARY KEY ("clientJobsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8deaf1fb817192a5373849494" ON "client_jobs_frameworks_frameworks" ("clientJobsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8fa38ed0e2c6906f8c0442dba1" ON "client_jobs_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "client_jobs_optional_frameworks_frameworks" ("clientJobsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_769de096b30c1952660e73509e5" PRIMARY KEY ("clientJobsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b338d6d1bea7281e71864cbf76" ON "client_jobs_optional_frameworks_frameworks" ("clientJobsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_89d64544c90af8da7f45cafa96" ON "client_jobs_optional_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "pipelines_jobs_client_jobs" ("pipelinesId" integer NOT NULL, "clientJobsId" integer NOT NULL, CONSTRAINT "PK_514fd81974402175ffab9d7f2e8" PRIMARY KEY ("pipelinesId", "clientJobsId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7bf38e86f80841cb1c2633df8a" ON "pipelines_jobs_client_jobs" ("pipelinesId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b913c6486c8c33b5571055acb5" ON "pipelines_jobs_client_jobs" ("clientJobsId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations_developers_developers" ("organizationsId" integer NOT NULL, "developersId" integer NOT NULL, CONSTRAINT "PK_a0b481064c26fd17a9a413034de" PRIMARY KEY ("organizationsId", "developersId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3a3f57fab1597238c5922c76f1" ON "organizations_developers_developers" ("organizationsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a8879f0ddec13c4bfc74ff56f9" ON "organizations_developers_developers" ("developersId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_9d9b039cb147f4917ea78bd748a" FOREIGN KEY ("authId") REFERENCES "auths"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD CONSTRAINT "FK_692a909ee0fa9383e7859f9b406" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_test_task_files" ADD CONSTRAINT "FK_c61d60d551bd0fa989e2183c3b2" FOREIGN KEY ("skillTestTaskId") REFERENCES "skill_test_tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_test_task_questions" ADD CONSTRAINT "FK_03e79bab853b4c4bef09ef1a3b5" FOREIGN KEY ("skillTestTaskId") REFERENCES "skill_test_tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_test_tasks" ADD CONSTRAINT "FK_082d77faf58583b42d86161aa35" FOREIGN KEY ("skillTestId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" ADD CONSTRAINT "FK_399534513fde7da175922ba0513" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" ADD CONSTRAINT "FK_dd4b80eeaded67f863b05e344fa" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD CONSTRAINT "FK_956a23e86aa22c5adb5c4ecb6b8" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD CONSTRAINT "FK_9185df40cdaff9c0c81854783a0" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history" ADD CONSTRAINT "FK_b418242b26e543ec471367f8924" FOREIGN KEY ("skillId") REFERENCES "developer_skills"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history" ADD CONSTRAINT "FK_b87f5881f9932d18d45603a980d" FOREIGN KEY ("skillTestId") REFERENCES "skill_tests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history" ADD CONSTRAINT "FK_009747b90c19857c5b500f45265" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_3cbf17fcf7be3d2f71c1e162799" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_4cc48db2edde4703f76fc15ec40" FOREIGN KEY ("profileId") REFERENCES "client_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_59c1e5e51addd6ebebf76230b37" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_files" ADD CONSTRAINT "FK_b46c6297845ce5889b5cff70e28" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_employments" ADD CONSTRAINT "FK_1a357c0f791384af3dae93b127e" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_employments" ADD CONSTRAINT "FK_b260e7114aa5a4af456a5c2e990" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ADD CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_94044996ea57477c9c0ef02a62f" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_df35527381879f3954833bda415" FOREIGN KEY ("candidateId") REFERENCES "pipeline_candidates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_note_files" ADD CONSTRAINT "FK_946b08cc07521791a42345d15c7" FOREIGN KEY ("noteId") REFERENCES "pipeline_candidate_notes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_notes" ADD CONSTRAINT "FK_37b8b4e87ab06ea1b9b70b260cc" FOREIGN KEY ("candidateId") REFERENCES "pipeline_candidates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_notes" ADD CONSTRAINT "FK_6fda098b45115742d33cd1d0888" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidates" ADD CONSTRAINT "FK_452c3f975807e7a11c8507c3c59" FOREIGN KEY ("pipelineId") REFERENCES "pipelines"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidates" ADD CONSTRAINT "FK_3eed082be5bd30cfa83fd4444ad" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidates" ADD CONSTRAINT "FK_239c5b472a2c5a0bdc9edb23ed5" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines" ADD CONSTRAINT "FK_84a7c41ceee41e3dbcef45eb4b2" FOREIGN KEY ("ownerId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines" ADD CONSTRAINT "FK_ad32cc5d7b97e8091ef17ba9b89" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_roles" ADD CONSTRAINT "FK_c638475c6d8f327dd2014206c6e" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_ae0789a5d97c561f1014d24e88f" FOREIGN KEY ("profileId") REFERENCES "agency_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_5baa09d8f88282f2222b825758f" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_814f782253240dddd578be5f998" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_test_files" ADD CONSTRAINT "FK_7d9f83be03979e369aae2fa4c71" FOREIGN KEY ("testId") REFERENCES "organization_tests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_tests" ADD CONSTRAINT "FK_f72b5da37650a9118820d1d2f8d" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD CONSTRAINT "FK_0f98d561d2be399c4783e475fa4" FOREIGN KEY ("founderId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351" FOREIGN KEY ("profileId") REFERENCES "developer_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b343de69371ff2e6e211b65d5e1" FOREIGN KEY ("settingId") REFERENCES "developer_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_3cef899df27e32176b17ac73320" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule_slots" ADD CONSTRAINT "FK_fe7917ceb94d11a52aa42adb0be" FOREIGN KEY ("scheduleId") REFERENCES "schedules"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule_slots" ADD CONSTRAINT "FK_1a65cb9d5f07e9ee67a5d56b6f6" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedules" ADD CONSTRAINT "FK_fd5fdf255edf06277ee190b754b" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedules" ADD CONSTRAINT "FK_65ec14014ecbc5cf28d3b2e9a01" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" ADD CONSTRAINT "FK_ffc67b817cd33c2d1d1399fd7fa" FOREIGN KEY ("profileId") REFERENCES "admin_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" ADD CONSTRAINT "FK_420cf6d31487d2f341b40d52e37" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" ADD CONSTRAINT "FK_742724d7a538808cc0dd80193c3" FOREIGN KEY ("skillTestsId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" ADD CONSTRAINT "FK_1b78c876727c23f85b356509d6b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_tags_frameworks" ADD CONSTRAINT "FK_ead87b41430e3eea5f381cda522" FOREIGN KEY ("skillTestsId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_tags_frameworks" ADD CONSTRAINT "FK_4c8c11ec3070a82a2977bfba134" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences_frameworks_frameworks" ADD CONSTRAINT "FK_ef1bbf1756afd5d20f3b3ec1cd3" FOREIGN KEY ("developerExperiencesId") REFERENCES "developer_experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences_frameworks_frameworks" ADD CONSTRAINT "FK_12f5e519e9651eae939d050c3c5" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" ADD CONSTRAINT "FK_c32f21bff4dbd5038a789c5f20c" FOREIGN KEY ("developerProjectsId") REFERENCES "developer_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" ADD CONSTRAINT "FK_8b2c2d0b98deb2e877adb31d7a5" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history_tags_frameworks" ADD CONSTRAINT "FK_40287e3139276496f04607b3b16" FOREIGN KEY ("developerSkillHistoryId") REFERENCES "developer_skill_history"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history_tags_frameworks" ADD CONSTRAINT "FK_12d15420814ccbd4e919746cf9b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" ADD CONSTRAINT "FK_d8deaf1fb817192a5373849494a" FOREIGN KEY ("clientJobsId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" ADD CONSTRAINT "FK_8fa38ed0e2c6906f8c0442dba18" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_optional_frameworks_frameworks" ADD CONSTRAINT "FK_b338d6d1bea7281e71864cbf76b" FOREIGN KEY ("clientJobsId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_optional_frameworks_frameworks" ADD CONSTRAINT "FK_89d64544c90af8da7f45cafa964" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines_jobs_client_jobs" ADD CONSTRAINT "FK_7bf38e86f80841cb1c2633df8af" FOREIGN KEY ("pipelinesId") REFERENCES "pipelines"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines_jobs_client_jobs" ADD CONSTRAINT "FK_b913c6486c8c33b5571055acb55" FOREIGN KEY ("clientJobsId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" ADD CONSTRAINT "FK_3a3f57fab1597238c5922c76f16" FOREIGN KEY ("organizationsId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" ADD CONSTRAINT "FK_a8879f0ddec13c4bfc74ff56f9a" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" DROP CONSTRAINT "FK_a8879f0ddec13c4bfc74ff56f9a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" DROP CONSTRAINT "FK_3a3f57fab1597238c5922c76f16"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines_jobs_client_jobs" DROP CONSTRAINT "FK_b913c6486c8c33b5571055acb55"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines_jobs_client_jobs" DROP CONSTRAINT "FK_7bf38e86f80841cb1c2633df8af"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_optional_frameworks_frameworks" DROP CONSTRAINT "FK_89d64544c90af8da7f45cafa964"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_optional_frameworks_frameworks" DROP CONSTRAINT "FK_b338d6d1bea7281e71864cbf76b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" DROP CONSTRAINT "FK_8fa38ed0e2c6906f8c0442dba18"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs_frameworks_frameworks" DROP CONSTRAINT "FK_d8deaf1fb817192a5373849494a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history_tags_frameworks" DROP CONSTRAINT "FK_12d15420814ccbd4e919746cf9b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history_tags_frameworks" DROP CONSTRAINT "FK_40287e3139276496f04607b3b16"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" DROP CONSTRAINT "FK_8b2c2d0b98deb2e877adb31d7a5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" DROP CONSTRAINT "FK_c32f21bff4dbd5038a789c5f20c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences_frameworks_frameworks" DROP CONSTRAINT "FK_12f5e519e9651eae939d050c3c5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences_frameworks_frameworks" DROP CONSTRAINT "FK_ef1bbf1756afd5d20f3b3ec1cd3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_tags_frameworks" DROP CONSTRAINT "FK_4c8c11ec3070a82a2977bfba134"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_tags_frameworks" DROP CONSTRAINT "FK_ead87b41430e3eea5f381cda522"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" DROP CONSTRAINT "FK_1b78c876727c23f85b356509d6b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_tests_frameworks_frameworks" DROP CONSTRAINT "FK_742724d7a538808cc0dd80193c3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" DROP CONSTRAINT "FK_420cf6d31487d2f341b40d52e37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" DROP CONSTRAINT "FK_ffc67b817cd33c2d1d1399fd7fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedules" DROP CONSTRAINT "FK_65ec14014ecbc5cf28d3b2e9a01"`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedules" DROP CONSTRAINT "FK_fd5fdf255edf06277ee190b754b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule_slots" DROP CONSTRAINT "FK_1a65cb9d5f07e9ee67a5d56b6f6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "schedule_slots" DROP CONSTRAINT "FK_fe7917ceb94d11a52aa42adb0be"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_3cef899df27e32176b17ac73320"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b343de69371ff2e6e211b65d5e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP CONSTRAINT "FK_0f98d561d2be399c4783e475fa4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_tests" DROP CONSTRAINT "FK_f72b5da37650a9118820d1d2f8d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_test_files" DROP CONSTRAINT "FK_7d9f83be03979e369aae2fa4c71"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_814f782253240dddd578be5f998"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_5baa09d8f88282f2222b825758f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_ae0789a5d97c561f1014d24e88f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_roles" DROP CONSTRAINT "FK_c638475c6d8f327dd2014206c6e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines" DROP CONSTRAINT "FK_ad32cc5d7b97e8091ef17ba9b89"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipelines" DROP CONSTRAINT "FK_84a7c41ceee41e3dbcef45eb4b2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidates" DROP CONSTRAINT "FK_239c5b472a2c5a0bdc9edb23ed5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidates" DROP CONSTRAINT "FK_3eed082be5bd30cfa83fd4444ad"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidates" DROP CONSTRAINT "FK_452c3f975807e7a11c8507c3c59"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_notes" DROP CONSTRAINT "FK_6fda098b45115742d33cd1d0888"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_notes" DROP CONSTRAINT "FK_37b8b4e87ab06ea1b9b70b260cc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_note_files" DROP CONSTRAINT "FK_946b08cc07521791a42345d15c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_df35527381879f3954833bda415"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_94044996ea57477c9c0ef02a62f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_jobs" DROP CONSTRAINT "FK_56f5d78995b9f2eb886e23e8c41"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_employments" DROP CONSTRAINT "FK_b260e7114aa5a4af456a5c2e990"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_employments" DROP CONSTRAINT "FK_1a357c0f791384af3dae93b127e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_job_files" DROP CONSTRAINT "FK_b46c6297845ce5889b5cff70e28"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_59c1e5e51addd6ebebf76230b37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_4cc48db2edde4703f76fc15ec40"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_3cbf17fcf7be3d2f71c1e162799"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history" DROP CONSTRAINT "FK_009747b90c19857c5b500f45265"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history" DROP CONSTRAINT "FK_b87f5881f9932d18d45603a980d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_skill_history" DROP CONSTRAINT "FK_b418242b26e543ec471367f8924"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP CONSTRAINT "FK_9185df40cdaff9c0c81854783a0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP CONSTRAINT "FK_956a23e86aa22c5adb5c4ecb6b8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" DROP CONSTRAINT "FK_dd4b80eeaded67f863b05e344fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" DROP CONSTRAINT "FK_399534513fde7da175922ba0513"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_test_tasks" DROP CONSTRAINT "FK_082d77faf58583b42d86161aa35"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_test_task_questions" DROP CONSTRAINT "FK_03e79bab853b4c4bef09ef1a3b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_test_task_files" DROP CONSTRAINT "FK_c61d60d551bd0fa989e2183c3b2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP CONSTRAINT "FK_692a909ee0fa9383e7859f9b406"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_9d9b039cb147f4917ea78bd748a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a8879f0ddec13c4bfc74ff56f9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3a3f57fab1597238c5922c76f1"`,
    );
    await queryRunner.query(`DROP TABLE "organizations_developers_developers"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b913c6486c8c33b5571055acb5"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7bf38e86f80841cb1c2633df8a"`,
    );
    await queryRunner.query(`DROP TABLE "pipelines_jobs_client_jobs"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_89d64544c90af8da7f45cafa96"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b338d6d1bea7281e71864cbf76"`,
    );
    await queryRunner.query(
      `DROP TABLE "client_jobs_optional_frameworks_frameworks"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8fa38ed0e2c6906f8c0442dba1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d8deaf1fb817192a5373849494"`,
    );
    await queryRunner.query(`DROP TABLE "client_jobs_frameworks_frameworks"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_12d15420814ccbd4e919746cf9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_40287e3139276496f04607b3b1"`,
    );
    await queryRunner.query(
      `DROP TABLE "developer_skill_history_tags_frameworks"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8b2c2d0b98deb2e877adb31d7a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c32f21bff4dbd5038a789c5f20"`,
    );
    await queryRunner.query(
      `DROP TABLE "developer_projects_frameworks_frameworks"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_12f5e519e9651eae939d050c3c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ef1bbf1756afd5d20f3b3ec1cd"`,
    );
    await queryRunner.query(
      `DROP TABLE "developer_experiences_frameworks_frameworks"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4c8c11ec3070a82a2977bfba13"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ead87b41430e3eea5f381cda52"`,
    );
    await queryRunner.query(`DROP TABLE "skill_tests_tags_frameworks"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_1b78c876727c23f85b356509d6"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_742724d7a538808cc0dd80193c"`,
    );
    await queryRunner.query(`DROP TABLE "skill_tests_frameworks_frameworks"`);
    await queryRunner.query(`DROP TABLE "admin_profiles"`);
    await queryRunner.query(`DROP TABLE "admins"`);
    await queryRunner.query(`DROP TABLE "schedules"`);
    await queryRunner.query(`DROP TABLE "schedule_slots"`);
    await queryRunner.query(`DROP TABLE "developers"`);
    await queryRunner.query(`DROP TABLE "developer_settings"`);
    await queryRunner.query(`DROP TABLE "organizations"`);
    await queryRunner.query(`DROP TABLE "organization_tests"`);
    await queryRunner.query(`DROP TABLE "organization_test_files"`);
    await queryRunner.query(`DROP TABLE "agencies"`);
    await queryRunner.query(`DROP TABLE "agency_roles"`);
    await queryRunner.query(`DROP TABLE "pipelines"`);
    await queryRunner.query(`DROP TABLE "pipeline_candidates"`);
    await queryRunner.query(`DROP TABLE "pipeline_candidate_notes"`);
    await queryRunner.query(`DROP TABLE "pipeline_candidate_note_files"`);
    await queryRunner.query(`DROP TABLE "pipeline_candidate_statuses"`);
    await queryRunner.query(`DROP TABLE "client_jobs"`);
    await queryRunner.query(`DROP TABLE "developer_employments"`);
    await queryRunner.query(`DROP TABLE "client_job_files"`);
    await queryRunner.query(`DROP TABLE "clients"`);
    await queryRunner.query(`DROP TABLE "client_profiles"`);
    await queryRunner.query(`DROP TABLE "agency_profiles"`);
    await queryRunner.query(`DROP TABLE "developer_skills"`);
    await queryRunner.query(`DROP TABLE "developer_skill_history"`);
    await queryRunner.query(`DROP TABLE "developer_projects"`);
    await queryRunner.query(`DROP TABLE "developer_experiences"`);
    await queryRunner.query(`DROP TABLE "developer_certifications"`);
    await queryRunner.query(`DROP TABLE "developer_educations"`);
    await queryRunner.query(`DROP TABLE "developer_profiles"`);
    await queryRunner.query(`DROP TABLE "skill_test_tasks"`);
    await queryRunner.query(`DROP TABLE "skill_test_task_questions"`);
    await queryRunner.query(`DROP TABLE "skill_tests"`);
    await queryRunner.query(`DROP TABLE "skill_test_task_files"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "frameworks"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP TABLE "auths"`);
  }
}
