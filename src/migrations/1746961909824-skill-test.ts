import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTest1746961909824 implements MigrationInterface {
    name = 'SkillTest1746961909824'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "skill_test_task_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "skillTestTaskId" integer, CONSTRAINT "PK_2b4e0c46abd56dbd022a76a354f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "skill_test_task_questions" ("id" SERIAL NOT NULL, "type" character varying NOT NULL, "description" character varying NOT NULL, "options" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "skillTestTaskId" integer, CONSTRAINT "PK_eea5af44cd0268eb7065e40f7c1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "skill_test_tasks" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying NOT NULL, "weight" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "skillTestId" integer, CONSTRAINT "PK_2a1470c38eaa7b264d5ded796c7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "skill_tests" ("id" SERIAL NOT NULL, "published" boolean NOT NULL DEFAULT false, "title" character varying NOT NULL, "description" character varying NOT NULL, "duration_minutes" integer, "duration_hours" integer, "duration_days" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, CONSTRAINT "PK_889b24879870717af586e381c13" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "frameworks" ADD "description" character varying`);
        await queryRunner.query(`ALTER TABLE "skill_test_task_files" ADD CONSTRAINT "FK_c61d60d551bd0fa989e2183c3b2" FOREIGN KEY ("skillTestTaskId") REFERENCES "skill_test_tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "skill_test_task_questions" ADD CONSTRAINT "FK_03e79bab853b4c4bef09ef1a3b5" FOREIGN KEY ("skillTestTaskId") REFERENCES "skill_test_tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "skill_test_tasks" ADD CONSTRAINT "FK_082d77faf58583b42d86161aa35" FOREIGN KEY ("skillTestId") REFERENCES "skill_tests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_test_tasks" DROP CONSTRAINT "FK_082d77faf58583b42d86161aa35"`);
        await queryRunner.query(`ALTER TABLE "skill_test_task_questions" DROP CONSTRAINT "FK_03e79bab853b4c4bef09ef1a3b5"`);
        await queryRunner.query(`ALTER TABLE "skill_test_task_files" DROP CONSTRAINT "FK_c61d60d551bd0fa989e2183c3b2"`);
        await queryRunner.query(`ALTER TABLE "frameworks" DROP COLUMN "description"`);
        await queryRunner.query(`DROP TABLE "skill_tests"`);
        await queryRunner.query(`DROP TABLE "skill_test_tasks"`);
        await queryRunner.query(`DROP TABLE "skill_test_task_questions"`);
        await queryRunner.query(`DROP TABLE "skill_test_task_files"`);
    }

}
