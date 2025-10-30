import { MigrationInterface, QueryRunner } from "typeorm";

export class UserTalent1761316979078 implements MigrationInterface {
    name = 'UserTalent1761316979078'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "talent_profiles" ("id" SERIAL NOT NULL, "name" character varying, "dob" TIMESTAMP WITH TIME ZONE, "country" character varying, "job_title" character varying, "years_of_experience" integer, "nationality" character varying, "about" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "talentId" integer, CONSTRAINT "REL_3a78d305dbe02430941c8665ea" UNIQUE ("talentId"), CONSTRAINT "PK_e4eee4327b8ed3e4c7cab5d4cc2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_experiences" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "company" character varying NOT NULL, "start_year" character varying NOT NULL, "end_year" character varying, "is_current" boolean NOT NULL DEFAULT false, "achievement" character varying, "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "talentId" integer, CONSTRAINT "PK_92878d5e1f17619e4c7d85b929c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_skills" ("id" SERIAL NOT NULL, "score" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "frameworkId" integer, "talentId" integer, CONSTRAINT "REL_4e3aa4452ca8222180bb61f5d6" UNIQUE ("frameworkId"), CONSTRAINT "PK_773329482ddf2f92d3061a93ccd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_job_preferences" ("id" SERIAL NOT NULL, "status" character varying, "locations" text array NOT NULL DEFAULT '{}', "work_setups" text array NOT NULL DEFAULT '{}', "job_arrangements" text array NOT NULL DEFAULT '{}', "timezones" text array NOT NULL DEFAULT '{}', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "talentId" integer, CONSTRAINT "REL_a9512d8f33113777c95264d7c3" UNIQUE ("talentId"), CONSTRAINT "PK_cb1d05c0e53c1eef92cb9c38d10" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talents" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "REL_6bf45e395f7793cbc23e67cd51" UNIQUE ("userId"), CONSTRAINT "PK_8cecf07c0d624cc503d6a36df52" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_projects" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "talentId" integer, CONSTRAINT "PK_1b4a1f4dac00fcf78e741107a3c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_experiences_frameworks_frameworks" ("talentExperiencesId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_c96e151f96432519aacca35fa69" PRIMARY KEY ("talentExperiencesId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_903f4c587764270dbaa31d41cd" ON "talent_experiences_frameworks_frameworks" ("talentExperiencesId") `);
        await queryRunner.query(`CREATE INDEX "IDX_8b00238472da414b88c1e46fe0" ON "talent_experiences_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`CREATE TABLE "talent_projects_frameworks_frameworks" ("talentProjectsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_60b7049e25fb781d340f8cba472" PRIMARY KEY ("talentProjectsId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d952b5f564fecf388dc0338b95" ON "talent_projects_frameworks_frameworks" ("talentProjectsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_ab787955b7aa3a3f644b5c9951" ON "talent_projects_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "users" ADD "email" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email")`);
        await queryRunner.query(`ALTER TABLE "users" ADD "phonenumber" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "username" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD CONSTRAINT "FK_3a78d305dbe02430941c8665ea7" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_experiences" ADD CONSTRAINT "FK_08532f8095192b5f564ff78cbf8" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD CONSTRAINT "FK_4e3aa4452ca8222180bb61f5d66" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD CONSTRAINT "FK_c906bbf30e3f5fc58ba720121b9" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_job_preferences" ADD CONSTRAINT "FK_a9512d8f33113777c95264d7c34" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talents" ADD CONSTRAINT "FK_6bf45e395f7793cbc23e67cd51a" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_projects" ADD CONSTRAINT "FK_bbad494a979c2bb1a40d345fd53" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_experiences_frameworks_frameworks" ADD CONSTRAINT "FK_903f4c587764270dbaa31d41cd3" FOREIGN KEY ("talentExperiencesId") REFERENCES "talent_experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "talent_experiences_frameworks_frameworks" ADD CONSTRAINT "FK_8b00238472da414b88c1e46fe01" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "talent_projects_frameworks_frameworks" ADD CONSTRAINT "FK_d952b5f564fecf388dc0338b951" FOREIGN KEY ("talentProjectsId") REFERENCES "talent_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "talent_projects_frameworks_frameworks" ADD CONSTRAINT "FK_ab787955b7aa3a3f644b5c9951b" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_projects_frameworks_frameworks" DROP CONSTRAINT "FK_ab787955b7aa3a3f644b5c9951b"`);
        await queryRunner.query(`ALTER TABLE "talent_projects_frameworks_frameworks" DROP CONSTRAINT "FK_d952b5f564fecf388dc0338b951"`);
        await queryRunner.query(`ALTER TABLE "talent_experiences_frameworks_frameworks" DROP CONSTRAINT "FK_8b00238472da414b88c1e46fe01"`);
        await queryRunner.query(`ALTER TABLE "talent_experiences_frameworks_frameworks" DROP CONSTRAINT "FK_903f4c587764270dbaa31d41cd3"`);
        await queryRunner.query(`ALTER TABLE "talent_projects" DROP CONSTRAINT "FK_bbad494a979c2bb1a40d345fd53"`);
        await queryRunner.query(`ALTER TABLE "talents" DROP CONSTRAINT "FK_6bf45e395f7793cbc23e67cd51a"`);
        await queryRunner.query(`ALTER TABLE "talent_job_preferences" DROP CONSTRAINT "FK_a9512d8f33113777c95264d7c34"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP CONSTRAINT "FK_c906bbf30e3f5fc58ba720121b9"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP CONSTRAINT "FK_4e3aa4452ca8222180bb61f5d66"`);
        await queryRunner.query(`ALTER TABLE "talent_experiences" DROP CONSTRAINT "FK_08532f8095192b5f564ff78cbf8"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP CONSTRAINT "FK_3a78d305dbe02430941c8665ea7"`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "phonenumber"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "email"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ab787955b7aa3a3f644b5c9951"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d952b5f564fecf388dc0338b95"`);
        await queryRunner.query(`DROP TABLE "talent_projects_frameworks_frameworks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8b00238472da414b88c1e46fe0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_903f4c587764270dbaa31d41cd"`);
        await queryRunner.query(`DROP TABLE "talent_experiences_frameworks_frameworks"`);
        await queryRunner.query(`DROP TABLE "talent_projects"`);
        await queryRunner.query(`DROP TABLE "talents"`);
        await queryRunner.query(`DROP TABLE "talent_job_preferences"`);
        await queryRunner.query(`DROP TABLE "talent_skills"`);
        await queryRunner.query(`DROP TABLE "talent_experiences"`);
        await queryRunner.query(`DROP TABLE "talent_profiles"`);
    }

}
