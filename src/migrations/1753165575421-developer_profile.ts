import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperProfile1753165575421 implements MigrationInterface {
    name = 'DeveloperProfile1753165575421'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "developer_settings" ("id" SERIAL NOT NULL, "status" character varying, "location" character varying, "work_setup" character varying, "start_work_hours" character varying, "end_work_hours" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d0213b1f7f9389293cb5ad57d4f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "developer_employments" ("id" SERIAL NOT NULL, "status" character varying, "start_work_date" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_d8eddfde2808569f9a9601cf8bb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_work_setup"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_start_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_employment_status"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_location"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_end_work_hours"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_start_work_date"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" DROP COLUMN "setting_status"`);
        await queryRunner.query(`ALTER TABLE "developers" ADD "settingId" integer`);
        await queryRunner.query(`ALTER TABLE "developers" ADD CONSTRAINT "UQ_b343de69371ff2e6e211b65d5e1" UNIQUE ("settingId")`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD CONSTRAINT "FK_1a357c0f791384af3dae93b127e" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "developers" ADD CONSTRAINT "FK_b343de69371ff2e6e211b65d5e1" FOREIGN KEY ("settingId") REFERENCES "developer_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developers" DROP CONSTRAINT "FK_b343de69371ff2e6e211b65d5e1"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP CONSTRAINT "FK_1a357c0f791384af3dae93b127e"`);
        await queryRunner.query(`ALTER TABLE "developers" DROP CONSTRAINT "UQ_b343de69371ff2e6e211b65d5e1"`);
        await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "settingId"`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_status" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_start_work_date" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_end_work_hours" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_location" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_employment_status" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_start_work_hours" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_profiles" ADD "setting_work_setup" character varying`);
        await queryRunner.query(`DROP TABLE "developer_employments"`);
        await queryRunner.query(`DROP TABLE "developer_settings"`);
    }

}
