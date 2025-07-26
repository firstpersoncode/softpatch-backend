import { MigrationInterface, QueryRunner } from "typeorm";

export class JobEmployments1753530741272 implements MigrationInterface {
    name = 'JobEmployments1753530741272'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "timezone"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP COLUMN "location"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP CONSTRAINT "FK_b260e7114aa5a4af456a5c2e990"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP CONSTRAINT "UQ_b260e7114aa5a4af456a5c2e990"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD CONSTRAINT "FK_b260e7114aa5a4af456a5c2e990" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_employments" DROP CONSTRAINT "FK_b260e7114aa5a4af456a5c2e990"`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD CONSTRAINT "UQ_b260e7114aa5a4af456a5c2e990" UNIQUE ("jobId")`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD CONSTRAINT "FK_b260e7114aa5a4af456a5c2e990" FOREIGN KEY ("jobId") REFERENCES "client_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "location" character varying`);
        await queryRunner.query(`ALTER TABLE "developer_employments" ADD "timezone" character varying`);
    }

}
