import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyGithubRef1765597617899 implements MigrationInterface {
    name = 'AgencyGithubRef1765597617899'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "github_team_slug"`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "github_org_slug" character varying`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "github_access_token" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "github_access_token"`);
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "github_org_slug"`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "github_team_slug" character varying`);
    }

}
