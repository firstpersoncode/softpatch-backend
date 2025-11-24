import { MigrationInterface, QueryRunner } from "typeorm";

export class OpeningLabels1763978098728 implements MigrationInterface {
    name = 'OpeningLabels1763978098728'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "opening_labels" ("id" SERIAL NOT NULL, "name" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "companyId" integer, CONSTRAINT "PK_a32cad286dc484734cf6bf03bf5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "openings_labels_opening_labels" ("openingsId" integer NOT NULL, "openingLabelsId" integer NOT NULL, CONSTRAINT "PK_25832c915fddd637018f76b8749" PRIMARY KEY ("openingsId", "openingLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c4f995ace8882f09f08d223afb" ON "openings_labels_opening_labels" ("openingsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_6b44f40804ef0585392ab91c14" ON "openings_labels_opening_labels" ("openingLabelsId") `);
        await queryRunner.query(`ALTER TABLE "opening_labels" ADD CONSTRAINT "FK_9967e8047849e6e6493cfb84831" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "openings_labels_opening_labels" ADD CONSTRAINT "FK_c4f995ace8882f09f08d223afb6" FOREIGN KEY ("openingsId") REFERENCES "openings"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "openings_labels_opening_labels" ADD CONSTRAINT "FK_6b44f40804ef0585392ab91c146" FOREIGN KEY ("openingLabelsId") REFERENCES "opening_labels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "openings_labels_opening_labels" DROP CONSTRAINT "FK_6b44f40804ef0585392ab91c146"`);
        await queryRunner.query(`ALTER TABLE "openings_labels_opening_labels" DROP CONSTRAINT "FK_c4f995ace8882f09f08d223afb6"`);
        await queryRunner.query(`ALTER TABLE "opening_labels" DROP CONSTRAINT "FK_9967e8047849e6e6493cfb84831"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6b44f40804ef0585392ab91c14"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c4f995ace8882f09f08d223afb"`);
        await queryRunner.query(`DROP TABLE "openings_labels_opening_labels"`);
        await queryRunner.query(`DROP TABLE "opening_labels"`);
    }

}
