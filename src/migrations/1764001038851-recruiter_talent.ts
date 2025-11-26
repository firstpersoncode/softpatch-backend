import { MigrationInterface, QueryRunner } from "typeorm";

export class RecruiterTalent1764001038851 implements MigrationInterface {
    name = 'RecruiterTalent1764001038851'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "recruiter_talents" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "talentId" integer, "groupId" integer, "recruiterId" integer, CONSTRAINT "PK_b09c9acb1a0c21d9eca624d8f65" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "recruiter_talent_group_labels" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "recruiterId" integer, CONSTRAINT "PK_efc5b0598679ac373cfd8194dac" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "recruiter_talent_groups" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "recruiterId" integer, CONSTRAINT "PK_eb68bec9d99d709eee427c5001e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "recruiter_talent_groups_labels_recruiter_talent_group_labels" ("recruiterTalentGroupsId" integer NOT NULL, "recruiterTalentGroupLabelsId" integer NOT NULL, CONSTRAINT "PK_75f55071c0353bed0d070bdd28b" PRIMARY KEY ("recruiterTalentGroupsId", "recruiterTalentGroupLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d8cf49a00d61e07cd299c2d982" ON "recruiter_talent_groups_labels_recruiter_talent_group_labels" ("recruiterTalentGroupsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_507f20ad88d57e3463aba2f628" ON "recruiter_talent_groups_labels_recruiter_talent_group_labels" ("recruiterTalentGroupLabelsId") `);
        await queryRunner.query(`ALTER TABLE "recruiter_talents" ADD CONSTRAINT "FK_d4246cdf844df78a619882537ed" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiter_talents" ADD CONSTRAINT "FK_c97d8ae90d2dd577349004ee66c" FOREIGN KEY ("groupId") REFERENCES "recruiter_talent_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiter_talents" ADD CONSTRAINT "FK_8a97deb67be9929698c64327f2f" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_group_labels" ADD CONSTRAINT "FK_62bac5e6e90a13d6035851c5d94" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_groups" ADD CONSTRAINT "FK_7bdf4c367322594f359e55bb1b3" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_groups_labels_recruiter_talent_group_labels" ADD CONSTRAINT "FK_d8cf49a00d61e07cd299c2d982b" FOREIGN KEY ("recruiterTalentGroupsId") REFERENCES "recruiter_talent_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_groups_labels_recruiter_talent_group_labels" ADD CONSTRAINT "FK_507f20ad88d57e3463aba2f628b" FOREIGN KEY ("recruiterTalentGroupLabelsId") REFERENCES "recruiter_talent_group_labels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "recruiter_talent_groups_labels_recruiter_talent_group_labels" DROP CONSTRAINT "FK_507f20ad88d57e3463aba2f628b"`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_groups_labels_recruiter_talent_group_labels" DROP CONSTRAINT "FK_d8cf49a00d61e07cd299c2d982b"`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_groups" DROP CONSTRAINT "FK_7bdf4c367322594f359e55bb1b3"`);
        await queryRunner.query(`ALTER TABLE "recruiter_talent_group_labels" DROP CONSTRAINT "FK_62bac5e6e90a13d6035851c5d94"`);
        await queryRunner.query(`ALTER TABLE "recruiter_talents" DROP CONSTRAINT "FK_8a97deb67be9929698c64327f2f"`);
        await queryRunner.query(`ALTER TABLE "recruiter_talents" DROP CONSTRAINT "FK_c97d8ae90d2dd577349004ee66c"`);
        await queryRunner.query(`ALTER TABLE "recruiter_talents" DROP CONSTRAINT "FK_d4246cdf844df78a619882537ed"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_507f20ad88d57e3463aba2f628"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d8cf49a00d61e07cd299c2d982"`);
        await queryRunner.query(`DROP TABLE "recruiter_talent_groups_labels_recruiter_talent_group_labels"`);
        await queryRunner.query(`DROP TABLE "recruiter_talent_groups"`);
        await queryRunner.query(`DROP TABLE "recruiter_talent_group_labels"`);
        await queryRunner.query(`DROP TABLE "recruiter_talents"`);
    }

}
