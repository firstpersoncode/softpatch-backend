import { MigrationInterface, QueryRunner } from "typeorm";

export class UserTalent1761556972969 implements MigrationInterface {
    name = 'UserTalent1761556972969'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "talent_resumes" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "talentId" integer, CONSTRAINT "PK_538519b8cad37bacacd9b8aa818" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "talent_resume_files" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "talentId" integer, CONSTRAINT "PK_a24a5ad5267ae3251842c192224" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "talent_resumes" ADD CONSTRAINT "FK_5b91671188ba3116acdcef1ca23" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "talent_resume_files" ADD CONSTRAINT "FK_170b4829f53b413cfbf25dd53c6" FOREIGN KEY ("talentId") REFERENCES "talents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "talent_resume_files" DROP CONSTRAINT "FK_170b4829f53b413cfbf25dd53c6"`);
        await queryRunner.query(`ALTER TABLE "talent_resumes" DROP CONSTRAINT "FK_5b91671188ba3116acdcef1ca23"`);
        await queryRunner.query(`DROP TABLE "talent_resume_files"`);
        await queryRunner.query(`DROP TABLE "talent_resumes"`);
    }

}
