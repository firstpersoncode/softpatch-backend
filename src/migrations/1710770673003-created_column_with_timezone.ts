import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatedColumnWithTimezone1710770673003
  implements MigrationInterface
{
  name = 'CreatedColumnWithTimezone1710770673003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "frameworks" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "frameworks" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "created_at"`);
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "frameworks" DROP COLUMN "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "frameworks" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
  }
}
