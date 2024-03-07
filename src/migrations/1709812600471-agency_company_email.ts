import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgencyCompanyEmail1709812600471 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agencies" RENAME COLUMN "email_address" TO "company_email"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agencies" RENAME COLUMN "company_email" TO "email_address"`,
    );
  }
}
