import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyDeveloper1717751604201 implements MigrationInterface {
  name = 'AgencyDeveloper1717751604201';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD "developerId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD CONSTRAINT "UQ_f03178ec334f6c4027e5494c08f" UNIQUE ("developerId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD CONSTRAINT "FK_f03178ec334f6c4027e5494c08f" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP CONSTRAINT "FK_f03178ec334f6c4027e5494c08f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP CONSTRAINT "UQ_f03178ec334f6c4027e5494c08f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP COLUMN "developerId"`,
    );
  }
}
