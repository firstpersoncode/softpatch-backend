import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperAgencyTests1746896349688 implements MigrationInterface {
    name = 'DeveloperAgencyTests1746896349688'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246"`);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "payload" jsonb NOT NULL, "send_at" TIMESTAMP, "read_at" TIMESTAMP, "types" character varying DEFAULT 'APP', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_692a909ee0fa9383e7859f9b406" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE SET NULL ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" DROP CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_692a909ee0fa9383e7859f9b406"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`ALTER TABLE "agency_tests_developers_developers" ADD CONSTRAINT "FK_cb538e1741fd5f17aefc5d5a246" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

}
