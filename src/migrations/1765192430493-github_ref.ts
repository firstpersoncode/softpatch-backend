import { MigrationInterface, QueryRunner } from "typeorm";

export class GithubRef1765192430493 implements MigrationInterface {
    name = 'GithubRef1765192430493'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "github_url" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "github_username" character varying`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" ADD "github_url" character varying`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" ADD "github_username" character varying`);
        await queryRunner.query(`ALTER TABLE "assessments" ADD "uid" character varying`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "github_access_token" character varying`);
        await queryRunner.query(`ALTER TABLE "tokens" ADD "github_refresh_token" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "github_refresh_token"`);
        await queryRunner.query(`ALTER TABLE "tokens" DROP COLUMN "github_access_token"`);
        await queryRunner.query(`ALTER TABLE "assessments" DROP COLUMN "uid"`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" DROP COLUMN "github_username"`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" DROP COLUMN "github_url"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "github_username"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "github_url"`);
    }

}
