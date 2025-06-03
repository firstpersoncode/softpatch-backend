import { MigrationInterface, QueryRunner } from "typeorm";

export class TestRef1748853535414 implements MigrationInterface {
    name = 'TestRef1748853535414'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "test_ref" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD "developerId" integer`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" ADD CONSTRAINT "FK_009747b90c19857c5b500f45265" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP CONSTRAINT "FK_009747b90c19857c5b500f45265"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "developerId"`);
        await queryRunner.query(`ALTER TABLE "developer_skill_history" DROP COLUMN "test_ref"`);
    }

}
