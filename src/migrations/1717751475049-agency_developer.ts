import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyDeveloper1717751475049 implements MigrationInterface {
  name = 'AgencyDeveloper1717751475049';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "start_date"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "salary"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "employment_status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "work_setup"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "work_hours"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "agencyDeveloperId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "UQ_9800f6d62689d8ac0dc3588ffd7" UNIQUE ("agencyDeveloperId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_9800f6d62689d8ac0dc3588ffd7" FOREIGN KEY ("agencyDeveloperId") REFERENCES "agency_developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_9800f6d62689d8ac0dc3588ffd7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "UQ_9800f6d62689d8ac0dc3588ffd7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "agencyDeveloperId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "work_hours" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "work_setup" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "employment_status" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "salary" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "start_date" TIMESTAMP NOT NULL`,
    );
  }
}
