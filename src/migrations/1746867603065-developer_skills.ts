import { MigrationInterface, QueryRunner } from "typeorm";

export class DeveloperSkills1746867603065 implements MigrationInterface {
    name = 'DeveloperSkills1746867603065'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "developer_skills" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP, "developerId" integer, CONSTRAINT "PK_d494dc22bd1fc7f8102a7a60690" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "developer_skills" ADD CONSTRAINT "FK_3cbf17fcf7be3d2f71c1e162799" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "developer_skills" DROP CONSTRAINT "FK_3cbf17fcf7be3d2f71c1e162799"`);
        await queryRunner.query(`DROP TABLE "developer_skills"`);
    }

}
