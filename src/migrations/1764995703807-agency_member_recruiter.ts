import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyMemberRecruiter1764995703807 implements MigrationInterface {
    name = 'AgencyMemberRecruiter1764995703807'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_members" ADD "recruiterId" integer`);
        await queryRunner.query(`ALTER TABLE "agency_members" ADD CONSTRAINT "FK_b7698ae96840d8ea491c23cb28f" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_members" DROP CONSTRAINT "FK_b7698ae96840d8ea491c23cb28f"`);
        await queryRunner.query(`ALTER TABLE "agency_members" DROP COLUMN "recruiterId"`);
    }

}
