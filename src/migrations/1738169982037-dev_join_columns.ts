import { MigrationInterface, QueryRunner } from 'typeorm';

export class DevJoinColumns1738169982037 implements MigrationInterface {
  name = 'DevJoinColumns1738169982037';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "REL_b1880ebda2d04ac5589bde3c35"`,
    );
    await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "profileId"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "developers" ADD "profileId" integer`);
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "REL_b1880ebda2d04ac5589bde3c35" UNIQUE ("profileId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351" FOREIGN KEY ("profileId") REFERENCES "developer_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
