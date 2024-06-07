import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyDeveloper1717760035985 implements MigrationInterface {
  name = 'AgencyDeveloper1717760035985';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_9800f6d62689d8ac0dc3588ffd7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" RENAME COLUMN "agencyDeveloperId" TO "agencyId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" RENAME CONSTRAINT "UQ_9800f6d62689d8ac0dc3588ffd7" TO "UQ_73eafdfcd83b29cb756891241a6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "UQ_73eafdfcd83b29cb756891241a6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_73eafdfcd83b29cb756891241a6" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_73eafdfcd83b29cb756891241a6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "UQ_73eafdfcd83b29cb756891241a6" UNIQUE ("agencyId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" RENAME CONSTRAINT "UQ_73eafdfcd83b29cb756891241a6" TO "UQ_9800f6d62689d8ac0dc3588ffd7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" RENAME COLUMN "agencyId" TO "agencyDeveloperId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_9800f6d62689d8ac0dc3588ffd7" FOREIGN KEY ("agencyDeveloperId") REFERENCES "agency_developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
