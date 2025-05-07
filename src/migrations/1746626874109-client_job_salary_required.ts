import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClientJobSalaryRequired1746626874109
  implements MigrationInterface
{
  name = 'ClientJobSalaryRequired1746626874109';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ALTER COLUMN "salary_min" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "client_jobs" ALTER COLUMN "salary_min" DROP NOT NULL`,
    );
  }
}
