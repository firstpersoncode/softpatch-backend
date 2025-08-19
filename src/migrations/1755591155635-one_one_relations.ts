import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOneRelations1755591155635 implements MigrationInterface {
  name = 'OneOneRelations1755591155635';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_9d9b039cb147f4917ea78bd748a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_4cc48db2edde4703f76fc15ec40"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_9a56bd9f9b4b27ef32d8c926120"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" DROP CONSTRAINT "FK_ac861eb7dbe86b1a753365daf2c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_ae0789a5d97c561f1014d24e88f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b343de69371ff2e6e211b65d5e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" DROP CONSTRAINT "FK_ffc67b817cd33c2d1d1399fd7fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "REL_9d9b039cb147f4917ea78bd748"`,
    );
    await queryRunner.query(`ALTER TABLE "sessions" DROP COLUMN "authId"`);
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "REL_4cc48db2edde4703f76fc15ec4"`,
    );
    await queryRunner.query(`ALTER TABLE "clients" DROP COLUMN "profileId"`);
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "jobId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" DROP COLUMN "testId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "REL_ae0789a5d97c561f1014d24e88"`,
    );
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN "profileId"`);
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "REL_b343de69371ff2e6e211b65d5e"`,
    );
    await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "settingId"`);
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "REL_b1880ebda2d04ac5589bde3c35"`,
    );
    await queryRunner.query(`ALTER TABLE "developers" DROP COLUMN "profileId"`);
    await queryRunner.query(
      `ALTER TABLE "admins" DROP CONSTRAINT "REL_ffc67b817cd33c2d1d1399fd7f"`,
    );
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "profileId"`);
    await queryRunner.query(`ALTER TABLE "auths" ADD "sessionId" integer`);
    await queryRunner.query(
      `ALTER TABLE "auths" ADD CONSTRAINT "UQ_45f1f33b8f4e4591973104c6371" UNIQUE ("sessionId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD "developerId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD CONSTRAINT "UQ_eec0bdaa4ac083e8cd86d5302e6" UNIQUE ("developerId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD "agencyId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD CONSTRAINT "UQ_21561ddb74c558a23032cef0997" UNIQUE ("agencyId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_profiles" ADD "clientId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_profiles" ADD CONSTRAINT "UQ_4900de1481238303c0d3a1b1909" UNIQUE ("clientId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_settings" ADD "developerId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_settings" ADD CONSTRAINT "UQ_af47092893cefe151ae48a49eaf" UNIQUE ("developerId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "admin_profiles" ADD "adminId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "admin_profiles" ADD CONSTRAINT "UQ_b22d52a645a9c711375e855391d" UNIQUE ("adminId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "auths" ADD CONSTRAINT "FK_45f1f33b8f4e4591973104c6371" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" ADD CONSTRAINT "FK_eec0bdaa4ac083e8cd86d5302e6" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" ADD CONSTRAINT "FK_21561ddb74c558a23032cef0997" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_profiles" ADD CONSTRAINT "FK_4900de1481238303c0d3a1b1909" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_settings" ADD CONSTRAINT "FK_af47092893cefe151ae48a49eaf" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "admin_profiles" ADD CONSTRAINT "FK_b22d52a645a9c711375e855391d" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "admin_profiles" DROP CONSTRAINT "FK_b22d52a645a9c711375e855391d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_settings" DROP CONSTRAINT "FK_af47092893cefe151ae48a49eaf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_profiles" DROP CONSTRAINT "FK_4900de1481238303c0d3a1b1909"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP CONSTRAINT "FK_21561ddb74c558a23032cef0997"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP CONSTRAINT "FK_eec0bdaa4ac083e8cd86d5302e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auths" DROP CONSTRAINT "FK_45f1f33b8f4e4591973104c6371"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admin_profiles" DROP CONSTRAINT "UQ_b22d52a645a9c711375e855391d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admin_profiles" DROP COLUMN "adminId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_settings" DROP CONSTRAINT "UQ_af47092893cefe151ae48a49eaf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_settings" DROP COLUMN "developerId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_profiles" DROP CONSTRAINT "UQ_4900de1481238303c0d3a1b1909"`,
    );
    await queryRunner.query(
      `ALTER TABLE "client_profiles" DROP COLUMN "clientId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP CONSTRAINT "UQ_21561ddb74c558a23032cef0997"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_profiles" DROP COLUMN "agencyId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP CONSTRAINT "UQ_eec0bdaa4ac083e8cd86d5302e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_profiles" DROP COLUMN "developerId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auths" DROP CONSTRAINT "UQ_45f1f33b8f4e4591973104c6371"`,
    );
    await queryRunner.query(`ALTER TABLE "auths" DROP COLUMN "sessionId"`);
    await queryRunner.query(`ALTER TABLE "admins" ADD "profileId" integer`);
    await queryRunner.query(
      `ALTER TABLE "admins" ADD CONSTRAINT "REL_ffc67b817cd33c2d1d1399fd7f" UNIQUE ("profileId")`,
    );
    await queryRunner.query(`ALTER TABLE "developers" ADD "profileId" integer`);
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "REL_b1880ebda2d04ac5589bde3c35" UNIQUE ("profileId")`,
    );
    await queryRunner.query(`ALTER TABLE "developers" ADD "settingId" integer`);
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "REL_b343de69371ff2e6e211b65d5e" UNIQUE ("settingId")`,
    );
    await queryRunner.query(`ALTER TABLE "agencies" ADD "profileId" integer`);
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "REL_ae0789a5d97c561f1014d24e88" UNIQUE ("profileId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" ADD "testId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" ADD "jobId" integer`,
    );
    await queryRunner.query(`ALTER TABLE "clients" ADD "profileId" integer`);
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "REL_4cc48db2edde4703f76fc15ec4" UNIQUE ("profileId")`,
    );
    await queryRunner.query(`ALTER TABLE "sessions" ADD "authId" integer`);
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "REL_9d9b039cb147f4917ea78bd748" UNIQUE ("authId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" ADD CONSTRAINT "FK_ffc67b817cd33c2d1d1399fd7fa" FOREIGN KEY ("profileId") REFERENCES "admin_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351" FOREIGN KEY ("profileId") REFERENCES "developer_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b343de69371ff2e6e211b65d5e1" FOREIGN KEY ("settingId") REFERENCES "developer_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_ae0789a5d97c561f1014d24e88f" FOREIGN KEY ("profileId") REFERENCES "agency_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_ac861eb7dbe86b1a753365daf2c" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pipeline_candidate_statuses" ADD CONSTRAINT "FK_9a56bd9f9b4b27ef32d8c926120" FOREIGN KEY ("testId") REFERENCES "organization_tests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_4cc48db2edde4703f76fc15ec40" FOREIGN KEY ("profileId") REFERENCES "client_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_9d9b039cb147f4917ea78bd748a" FOREIGN KEY ("authId") REFERENCES "auths"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
