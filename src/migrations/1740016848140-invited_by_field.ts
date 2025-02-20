import { MigrationInterface, QueryRunner } from 'typeorm';

export class InvitedByField1740016848140 implements MigrationInterface {
  name = 'InvitedByField1740016848140';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_769ece97e404f19e272f9e6bb5f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_769ece97e404f19e272f9e6bb5f" FOREIGN KEY ("invitedById") REFERENCES "agencies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_769ece97e404f19e272f9e6bb5f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_769ece97e404f19e272f9e6bb5f" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
