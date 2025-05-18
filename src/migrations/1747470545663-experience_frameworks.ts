import { MigrationInterface, QueryRunner } from "typeorm";

export class ExperienceFrameworks1747470545663 implements MigrationInterface {
    name = 'ExperienceFrameworks1747470545663'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "developer_experiences_frameworks_frameworks" ("developerExperiencesId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_97cd7cfcfca269fd45edbb9ef3c" PRIMARY KEY ("developerExperiencesId", "frameworksId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ef1bbf1756afd5d20f3b3ec1cd" ON "developer_experiences_frameworks_frameworks" ("developerExperiencesId") `);
        await queryRunner.query(`CREATE INDEX "IDX_12f5e519e9651eae939d050c3c" ON "developer_experiences_frameworks_frameworks" ("frameworksId") `);
        await queryRunner.query(`ALTER TABLE "developer_experiences" ADD "custom_frameworks" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "developer_experiences_frameworks_frameworks" ADD CONSTRAINT "FK_ef1bbf1756afd5d20f3b3ec1cd3" FOREIGN KEY ("developerExperiencesId") REFERENCES "developer_experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "developer_experiences_frameworks_frameworks" ADD CONSTRAINT "FK_12f5e519e9651eae939d050c3c5" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_experiences_frameworks_frameworks" DROP CONSTRAINT "FK_12f5e519e9651eae939d050c3c5"`);
        await queryRunner.query(`ALTER TABLE "developer_experiences_frameworks_frameworks" DROP CONSTRAINT "FK_ef1bbf1756afd5d20f3b3ec1cd3"`);
        await queryRunner.query(`ALTER TABLE "developer_experiences" DROP COLUMN "custom_frameworks"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_12f5e519e9651eae939d050c3c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ef1bbf1756afd5d20f3b3ec1cd"`);
        await queryRunner.query(`DROP TABLE "developer_experiences_frameworks_frameworks"`);
    }

}
