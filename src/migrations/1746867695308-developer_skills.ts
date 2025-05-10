import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperSkills1746867695308 implements MigrationInterface {
    name = 'DeveloperSkills1746867695308'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "frameworkId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "UQ_55139e88d1e25cf6804d249aa36" UNIQUE ("frameworkId")`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "UQ_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "frameworkId"`);
    }

}
