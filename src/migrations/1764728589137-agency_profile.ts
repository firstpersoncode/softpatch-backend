import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyProfile1764728589137 implements MigrationInterface {
    name = 'AgencyProfile1764728589137'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "agency_profiles" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying, "location" character varying, "timezone" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "agencyId" integer, CONSTRAINT "REL_21561ddb74c558a23032cef099" UNIQUE ("agencyId"), CONSTRAINT "PK_e3d8435f2fbb8f2133b4eb29e46" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "timezone"`);
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "location"`);
        await queryRunner.query(`ALTER TABLE "agency_profiles" ADD CONSTRAINT "FK_21561ddb74c558a23032cef0997" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_profiles" DROP CONSTRAINT "FK_21561ddb74c558a23032cef0997"`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "location" character varying`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "description" character varying`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "name" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "agencies" ADD "timezone" character varying`);
        await queryRunner.query(`DROP TABLE "agency_profiles"`);
    }

}
