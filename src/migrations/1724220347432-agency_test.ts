import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyTest1724220347432 implements MigrationInterface {
    name = 'AgencyTest1724220347432'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_test_files" DROP CONSTRAINT "FK_eb24b8495ffefe765fc07f30fea"`);
        await queryRunner.query(`ALTER TABLE "agency_test_files" ADD CONSTRAINT "FK_eb24b8495ffefe765fc07f30fea" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_test_files" DROP CONSTRAINT "FK_eb24b8495ffefe765fc07f30fea"`);
        await queryRunner.query(`ALTER TABLE "agency_test_files" ADD CONSTRAINT "FK_eb24b8495ffefe765fc07f30fea" FOREIGN KEY ("testId") REFERENCES "agency_tests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
