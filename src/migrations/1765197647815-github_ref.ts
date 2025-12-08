import { MigrationInterface, QueryRunner } from "typeorm";

export class GithubRef1765197647815 implements MigrationInterface {
    name = 'GithubRef1765197647815'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "github_url"`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" DROP COLUMN "github_username"`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" DROP COLUMN "github_url"`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" DROP COLUMN "github_username"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "github_url" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "github_username" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "github_username"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "github_url"`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" ADD "github_username" character varying`);
        await queryRunner.query(`ALTER TABLE "recruiter_profiles" ADD "github_url" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "github_username" character varying`);
        await queryRunner.query(`ALTER TABLE "talent_profiles" ADD "github_url" character varying`);
    }

}
