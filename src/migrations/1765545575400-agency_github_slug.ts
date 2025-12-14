import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyGithubSlug1765545575400 implements MigrationInterface {
    name = 'AgencyGithubSlug1765545575400'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "uid"`);
        // await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "github_access_token"`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "github_team_slug" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "github_team_slug"`);
        // await queryRunner.query(`ALTER TABLE "agencies" ADD "github_access_token" character varying`);
        // await queryRunner.query(`ALTER TABLE "agencies" ADD "uid" character varying`);
    }

}
