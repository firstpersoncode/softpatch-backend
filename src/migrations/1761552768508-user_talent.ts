import { MigrationInterface, QueryRunner } from "typeorm";

export class UserTalent1761552768508 implements MigrationInterface {
    name = 'UserTalent1761552768508'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_projects" ADD "link" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_projects" ADD "start_year" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "talent_projects" ADD "end_year" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_projects" ADD "is_current" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "talent_projects" ADD "about" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD "self_score" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "talent_skills" ADD "verified" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP COLUMN "verified"`);
        await queryRunner.query(`ALTER TABLE "talent_skills" DROP COLUMN "self_score"`);
        await queryRunner.query(`ALTER TABLE "talent_projects" DROP COLUMN "about"`);
        await queryRunner.query(`ALTER TABLE "talent_projects" DROP COLUMN "is_current"`);
        await queryRunner.query(`ALTER TABLE "talent_projects" DROP COLUMN "end_year"`);
        await queryRunner.query(`ALTER TABLE "talent_projects" DROP COLUMN "start_year"`);
        await queryRunner.query(`ALTER TABLE "talent_projects" DROP COLUMN "link"`);
    }

}
