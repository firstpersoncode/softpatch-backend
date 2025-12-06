import { MigrationInterface, QueryRunner } from "typeorm";

export class RecruiterCalendar1765033083423 implements MigrationInterface {
    name = 'RecruiterCalendar1765033083423'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "recruiter_calendars" ("id" SERIAL NOT NULL, "calendarId" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "recruiterId" integer, CONSTRAINT "PK_e2bf9191a6958bec01ef6a17c04" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "recruiter_calendars" ADD CONSTRAINT "FK_9b3bcb4dec87ce71ff77783e0bc" FOREIGN KEY ("recruiterId") REFERENCES "recruiters"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "recruiter_calendars" DROP CONSTRAINT "FK_9b3bcb4dec87ce71ff77783e0bc"`);
        await queryRunner.query(`DROP TABLE "recruiter_calendars"`);
    }

}
