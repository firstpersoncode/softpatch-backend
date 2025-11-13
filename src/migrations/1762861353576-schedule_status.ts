import { MigrationInterface, QueryRunner } from "typeorm";

export class ScheduleStatus1762861353576 implements MigrationInterface {
    name = 'ScheduleStatus1762861353576'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "company_invitations" ("id" SERIAL NOT NULL, "role" character varying NOT NULL DEFAULT 'member', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "companyId" integer, "senderId" integer, "recipientId" integer, CONSTRAINT "PK_f73da096e85d9dcfaee9fb4ea5e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "companies" DROP COLUMN "type"`);
        await queryRunner.query(`ALTER TABLE "company_invitations" ADD CONSTRAINT "FK_9955c6fc3e8c37d502265ce846d" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_invitations" ADD CONSTRAINT "FK_736776e09b481f55ac8f7eb75d7" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_invitations" ADD CONSTRAINT "FK_ce206ea4e896d4a834a9fd6ea51" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_invitations" DROP CONSTRAINT "FK_ce206ea4e896d4a834a9fd6ea51"`);
        await queryRunner.query(`ALTER TABLE "company_invitations" DROP CONSTRAINT "FK_736776e09b481f55ac8f7eb75d7"`);
        await queryRunner.query(`ALTER TABLE "company_invitations" DROP CONSTRAINT "FK_9955c6fc3e8c37d502265ce846d"`);
        await queryRunner.query(`ALTER TABLE "companies" ADD "type" character varying`);
        await queryRunner.query(`DROP TABLE "company_invitations"`);
    }

}
