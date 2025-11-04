import { MigrationInterface, QueryRunner } from "typeorm";

export class Assessment1762239747505 implements MigrationInterface {
    name = 'Assessment1762239747505'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "assessment_questions" ("id" SERIAL NOT NULL, "index" integer NOT NULL DEFAULT '0', "description" character varying NOT NULL, "options" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "taskId" integer, CONSTRAINT "PK_b47caf1bca7fa7b888dd02cfe73" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "assessment_tasks" ("id" SERIAL NOT NULL, "index" integer NOT NULL DEFAULT '0', "name" character varying NOT NULL, "description" character varying NOT NULL, "points" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "assessmentId" integer, CONSTRAINT "PK_d1889d8c8ab6517f453a5dbfd11" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "assessments" ("id" SERIAL NOT NULL, "published" boolean NOT NULL DEFAULT false, "title" character varying NOT NULL, "description" character varying NOT NULL, "level" character varying NOT NULL DEFAULT 'Intermediate', "min_score" integer, "duration_minutes" integer, "duration_hours" integer, "duration_days" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, CONSTRAINT "PK_a3442bd80a00e9111cefca57f6c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_skill_assessments" ("id" SERIAL NOT NULL, "status" character varying, "score" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "logs" jsonb NOT NULL DEFAULT '[]', "assessmentId" integer, "skillId" integer, CONSTRAINT "PK_07fe221a5d9beaaa398b2a0305d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "assessments_frameworks_frameworks" ("assessmentsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_30e2e81925193d5456173c6af4a" PRIMARY KEY ("assessmentsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c26605a3edcb3c5a207794b726" ON "assessments_frameworks_frameworks" ("assessmentsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_a8660322cd4a9e6c8dea1baebc" ON "assessments_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`CREATE TABLE "assessments_tags_frameworks" ("assessmentsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_0a06e30beef1c3552feb8eb5f87" PRIMARY KEY ("assessmentsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0961655d9bac6c933a66f91076" ON "assessments_tags_frameworks" ("assessmentsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_77847dbcaa6db46ce42a18b141" ON "assessments_tags_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP COLUMN "score"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP COLUMN "verified"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD "verified_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "assessment_questions" ADD CONSTRAINT "FK_ea6af0ada18c4c337796bb2f0b5" FOREIGN KEY ("taskId") REFERENCES "assessment_tasks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessment_tasks" ADD CONSTRAINT "FK_a63c850e9a17289869da283336d" FOREIGN KEY ("assessmentId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_skill_assessments" ADD CONSTRAINT "FK_c67862040178880500e0911bb87" FOREIGN KEY ("assessmentId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_skill_assessments" ADD CONSTRAINT "FK_a59bb5f79b920027cd30667d41e" FOREIGN KEY ("skillId") REFERENCES "talent_skills"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessments_frameworks_frameworks" ADD CONSTRAINT "FK_c26605a3edcb3c5a207794b7263" FOREIGN KEY ("assessmentsId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "assessments_frameworks_frameworks" ADD CONSTRAINT "FK_a8660322cd4a9e6c8dea1baebcb" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "assessments_tags_frameworks" ADD CONSTRAINT "FK_0961655d9bac6c933a66f91076a" FOREIGN KEY ("assessmentsId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "assessments_tags_frameworks" ADD CONSTRAINT "FK_77847dbcaa6db46ce42a18b141d" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assessments_tags_frameworks" DROP CONSTRAINT "FK_77847dbcaa6db46ce42a18b141d"`);
        await queryRunner.query(`ALTER TABLE "assessments_tags_frameworks" DROP CONSTRAINT "FK_0961655d9bac6c933a66f91076a"`);
        await queryRunner.query(`ALTER TABLE "assessments_frameworks_frameworks" DROP CONSTRAINT "FK_a8660322cd4a9e6c8dea1baebcb"`);
        await queryRunner.query(`ALTER TABLE "assessments_frameworks_frameworks" DROP CONSTRAINT "FK_c26605a3edcb3c5a207794b7263"`);
        await queryRunner.query(`ALTER TABLE "talent_skill_assessments" DROP CONSTRAINT "FK_a59bb5f79b920027cd30667d41e"`);
        await queryRunner.query(`ALTER TABLE "talent_skill_assessments" DROP CONSTRAINT "FK_c67862040178880500e0911bb87"`);
        await queryRunner.query(`ALTER TABLE "assessment_tasks" DROP CONSTRAINT "FK_a63c850e9a17289869da283336d"`);
        await queryRunner.query(`ALTER TABLE "assessment_questions" DROP CONSTRAINT "FK_ea6af0ada18c4c337796bb2f0b5"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP COLUMN "verified_at"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD "verified" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD "score" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`DROP INDEX "public"."IDX_77847dbcaa6db46ce42a18b141"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0961655d9bac6c933a66f91076"`);
        await queryRunner.query(`DROP TABLE "assessments_tags_frameworks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a8660322cd4a9e6c8dea1baebc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c26605a3edcb3c5a207794b726"`);
        await queryRunner.query(`DROP TABLE "assessments_frameworks_frameworks"`);
        await queryRunner.query(`DROP TABLE "talent_skill_assessments"`);
        await queryRunner.query(`DROP TABLE "assessments"`);
        await queryRunner.query(`DROP TABLE "assessment_tasks"`);
        await queryRunner.query(`DROP TABLE "assessment_questions"`);
    }

}
