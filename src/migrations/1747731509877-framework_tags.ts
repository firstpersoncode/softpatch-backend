import { MigrationInterface, QueryRunner } from "typeorm";

export class FrameworkTags1747731509877 implements MigrationInterface {
    name = 'FrameworkTags1747731509877'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "frameworks_tags_frameworks" ("frameworksId_1" integer NOT NULL, "frameworksId_2" integer NOT NULL, CONSTRAINT "PK_fb102c682c8e0247cc4ab01c827" PRIMARY KEY ("frameworksId_1", "frameworksId_2"))`);
        await queryRunner.query(`CREATE INDEX "IDX_648e856bd142cfb9deefc43431" ON "frameworks_tags_frameworks" ("frameworksId_1") `);
        await queryRunner.query(`CREATE INDEX "IDX_d6841894b98073c8777304585e" ON "frameworks_tags_frameworks" ("frameworksId_2") `);
        await queryRunner.query(`ALTER TABLE "frameworks_tags_frameworks" ADD CONSTRAINT "FK_648e856bd142cfb9deefc434310" FOREIGN KEY ("frameworksId_1") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "frameworks_tags_frameworks" ADD CONSTRAINT "FK_d6841894b98073c8777304585ee" FOREIGN KEY ("frameworksId_2") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "frameworks_tags_frameworks" DROP CONSTRAINT "FK_d6841894b98073c8777304585ee"`);
        await queryRunner.query(`ALTER TABLE "frameworks_tags_frameworks" DROP CONSTRAINT "FK_648e856bd142cfb9deefc434310"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d6841894b98073c8777304585e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_648e856bd142cfb9deefc43431"`);
        await queryRunner.query(`DROP TABLE "frameworks_tags_frameworks"`);
    }

}
