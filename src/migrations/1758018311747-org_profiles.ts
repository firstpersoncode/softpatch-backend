import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrgProfiles1758018311747 implements MigrationInterface {
  name = 'OrgProfiles1758018311747';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "organization_developer_profiles" ("id" SERIAL NOT NULL, "location" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "organizationId" integer, "developerId" integer, CONSTRAINT "REL_22b1af724d813ee6cca0f12880" UNIQUE ("developerId"), CONSTRAINT "PK_99859176ff4555216c9d6e1144a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "organization_developer_skills" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "frameworkId" integer, "profileId" integer, CONSTRAINT "PK_310f7ea3862f8b860c7bad97765" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_profiles" ADD CONSTRAINT "FK_b7275b5ed92af2d23e4e9e44e0a" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_profiles" ADD CONSTRAINT "FK_22b1af724d813ee6cca0f12880d" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_skills" ADD CONSTRAINT "FK_ccc333251bb85f53b4bc3dcfa15" FOREIGN KEY ("frameworkId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_skills" ADD CONSTRAINT "FK_5d7f77c5b8eb40ff85981ea947d" FOREIGN KEY ("profileId") REFERENCES "organization_developer_profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization_developer_skills" DROP CONSTRAINT "FK_5d7f77c5b8eb40ff85981ea947d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_skills" DROP CONSTRAINT "FK_ccc333251bb85f53b4bc3dcfa15"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_profiles" DROP CONSTRAINT "FK_22b1af724d813ee6cca0f12880d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization_developer_profiles" DROP CONSTRAINT "FK_b7275b5ed92af2d23e4e9e44e0a"`,
    );
    await queryRunner.query(`DROP TABLE "organization_developer_skills"`);
    await queryRunner.query(`DROP TABLE "organization_developer_profiles"`);
  }
}
