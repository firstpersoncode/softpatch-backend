import { MigrationInterface, QueryRunner } from "typeorm";

export class SkillTestsHistory1747586637724 implements MigrationInterface {
    name = 'SkillTestsHistory1747586637724'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`CREATE TABLE "developer_skill_history" ("id" SERIAL NOT NULL, "score" integer NOT NULL DEFAULT '0', "title" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "tasks" jsonb NOT NULL DEFAULT '[]', "skillId" integer, CONSTRAINT "PK_8de59aab50a991c7a402c022d2c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD "name" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD CONSTRAINT "FK_b418242b26e543ec471367f8924" FOREIGN KEY ("skillId") REFERENCES "developer_skills"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_55139e88d1e25cf6804d249aa36"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP CONSTRAINT "FK_b418242b26e543ec471367f8924"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP COLUMN "name"`);
        await queryRunner.query(`DROP TABLE "developer_skill_history"`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_55139e88d1e25cf6804d249aa36" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
