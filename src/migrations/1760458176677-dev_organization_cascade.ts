import { MigrationInterface, QueryRunner } from 'typeorm';

export class DevOrganizationCascade1760458176677 implements MigrationInterface {
  name = 'DevOrganizationCascade1760458176677';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" DROP CONSTRAINT "FK_a8879f0ddec13c4bfc74ff56f9a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" ADD CONSTRAINT "FK_a8879f0ddec13c4bfc74ff56f9a" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" DROP CONSTRAINT "FK_a8879f0ddec13c4bfc74ff56f9a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations_developers_developers" ADD CONSTRAINT "FK_a8879f0ddec13c4bfc74ff56f9a" FOREIGN KEY ("developersId") REFERENCES "developers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
