import { MigrationInterface, QueryRunner } from 'typeorm';

export class DevJoinColumns1738170629801 implements MigrationInterface {
  name = 'DevJoinColumns1738170629801';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP CONSTRAINT "FK_eec0bdaa4ac083e8cd86d5302e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP CONSTRAINT "UQ_eec0bdaa4ac083e8cd86d5302e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "developerId"`,
    );
    await queryRunner.query(`ALTER TABLE "developers" ADD "profileId" integer`);
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "UQ_b1880ebda2d04ac5589bde3c351" UNIQUE ("profileId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351" FOREIGN KEY ("profileId") REFERENCES "developer_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "UQ_b1880ebda2d04ac5589bde3c351"`,
    );
    await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "profileId"`);
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "developerId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD CONSTRAINT "UQ_eec0bdaa4ac083e8cd86d5302e6" UNIQUE ("developerId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD CONSTRAINT "FK_eec0bdaa4ac083e8cd86d5302e6" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
