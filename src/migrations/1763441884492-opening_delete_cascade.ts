import { MigrationInterface, QueryRunner } from "typeorm";

export class OpeningDeleteCascade1763441884492 implements MigrationInterface {
    name = 'OpeningDeleteCascade1763441884492'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP CONSTRAINT "FK_aad6e5a06fd2d471c31a8458e14"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD CONSTRAINT "FK_aad6e5a06fd2d471c31a8458e14" FOREIGN KEY ("openingId") REFERENCES "openings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "opening_pipelines" DROP CONSTRAINT "FK_aad6e5a06fd2d471c31a8458e14"`);
        await queryRunner.query(`ALTER TABLE "opening_pipelines" ADD CONSTRAINT "FK_aad6e5a06fd2d471c31a8458e14" FOREIGN KEY ("openingId") REFERENCES "openings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
