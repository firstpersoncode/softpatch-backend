import { MigrationInterface, QueryRunner } from "typeorm";

export class TaskWeightToPoints1747551352302 implements MigrationInterface {
    name = 'TaskWeightToPoints1747551352302'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_test_tasks" RENAME COLUMN "weight" TO "points"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "skill_test_tasks" RENAME COLUMN "points" TO "weight"`);
    }

}
