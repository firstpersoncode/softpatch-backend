import { MigrationInterface, QueryRunner } from "typeorm";

export class AgencyLabels1764727850391 implements MigrationInterface {
    name = 'AgencyLabels1764727850391'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "agency_labels" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "agencyId" integer, CONSTRAINT "PK_c017120c12ba2cc3b5395c47abe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "assessments_labels_agency_labels" ("assessmentsId" integer NOT NULL, "agencyLabelsId" integer NOT NULL, CONSTRAINT "PK_5051c3a0926b8812a15846afd52" PRIMARY KEY ("assessmentsId", "agencyLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5ebbfd9026394292a4723a0466" ON "assessments_labels_agency_labels" ("assessmentsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_ebf0923b5dba511ae4334e92e2" ON "assessments_labels_agency_labels" ("agencyLabelsId") `);
        await queryRunner.query(`CREATE TABLE "openings_labels_agency_labels" ("openingsId" integer NOT NULL, "agencyLabelsId" integer NOT NULL, CONSTRAINT "PK_7781861aa26641441329c203b0a" PRIMARY KEY ("openingsId", "agencyLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1d40c0a522f0c7b699ba3aed10" ON "openings_labels_agency_labels" ("openingsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_89534a2578a6d160c0d019a429" ON "openings_labels_agency_labels" ("agencyLabelsId") `);
        await queryRunner.query(`CREATE TABLE "opening_candidates_labels_agency_labels" ("openingCandidatesId" integer NOT NULL, "agencyLabelsId" integer NOT NULL, CONSTRAINT "PK_65d844920e141b70b6b277afb8f" PRIMARY KEY ("openingCandidatesId", "agencyLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_3cf2ff693e1cf2ee212e9a4bc7" ON "opening_candidates_labels_agency_labels" ("openingCandidatesId") `);
        await queryRunner.query(`CREATE INDEX "IDX_e0a5e5a50a225b5128214438bd" ON "opening_candidates_labels_agency_labels" ("agencyLabelsId") `);
        await queryRunner.query(`CREATE TABLE "agency_talent_groups_labels_agency_labels" ("agencyTalentGroupsId" integer NOT NULL, "agencyLabelsId" integer NOT NULL, CONSTRAINT "PK_9a07c7db240062f3002da720af5" PRIMARY KEY ("agencyTalentGroupsId", "agencyLabelsId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ebfe8fa174b39ed82dd2a35201" ON "agency_talent_groups_labels_agency_labels" ("agencyTalentGroupsId") `);
        await queryRunner.query(`CREATE INDEX "IDX_5285ee5aa29d261dd12d741077" ON "agency_talent_groups_labels_agency_labels" ("agencyLabelsId") `);
        await queryRunner.query(`ALTER TABLE "agency_labels" ADD CONSTRAINT "FK_60c782f5f548d465d5c1735c3e6" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_agency_labels" ADD CONSTRAINT "FK_5ebbfd9026394292a4723a04668" FOREIGN KEY ("assessmentsId") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_agency_labels" ADD CONSTRAINT "FK_ebf0923b5dba511ae4334e92e20" FOREIGN KEY ("agencyLabelsId") REFERENCES "agency_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "openings_labels_agency_labels" ADD CONSTRAINT "FK_1d40c0a522f0c7b699ba3aed109" FOREIGN KEY ("openingsId") REFERENCES "openings"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "openings_labels_agency_labels" ADD CONSTRAINT "FK_89534a2578a6d160c0d019a4293" FOREIGN KEY ("agencyLabelsId") REFERENCES "agency_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_agency_labels" ADD CONSTRAINT "FK_3cf2ff693e1cf2ee212e9a4bc76" FOREIGN KEY ("openingCandidatesId") REFERENCES "opening_candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_agency_labels" ADD CONSTRAINT "FK_e0a5e5a50a225b5128214438bd2" FOREIGN KEY ("agencyLabelsId") REFERENCES "agency_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "agency_talent_groups_labels_agency_labels" ADD CONSTRAINT "FK_ebfe8fa174b39ed82dd2a35201c" FOREIGN KEY ("agencyTalentGroupsId") REFERENCES "agency_talent_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "agency_talent_groups_labels_agency_labels" ADD CONSTRAINT "FK_5285ee5aa29d261dd12d741077e" FOREIGN KEY ("agencyLabelsId") REFERENCES "agency_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agency_talent_groups_labels_agency_labels" DROP CONSTRAINT "FK_5285ee5aa29d261dd12d741077e"`);
        await queryRunner.query(`ALTER TABLE "agency_talent_groups_labels_agency_labels" DROP CONSTRAINT "FK_ebfe8fa174b39ed82dd2a35201c"`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_agency_labels" DROP CONSTRAINT "FK_e0a5e5a50a225b5128214438bd2"`);
        await queryRunner.query(`ALTER TABLE "opening_candidates_labels_agency_labels" DROP CONSTRAINT "FK_3cf2ff693e1cf2ee212e9a4bc76"`);
        await queryRunner.query(`ALTER TABLE "openings_labels_agency_labels" DROP CONSTRAINT "FK_89534a2578a6d160c0d019a4293"`);
        await queryRunner.query(`ALTER TABLE "openings_labels_agency_labels" DROP CONSTRAINT "FK_1d40c0a522f0c7b699ba3aed109"`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_agency_labels" DROP CONSTRAINT "FK_ebf0923b5dba511ae4334e92e20"`);
        await queryRunner.query(`ALTER TABLE "assessments_labels_agency_labels" DROP CONSTRAINT "FK_5ebbfd9026394292a4723a04668"`);
        await queryRunner.query(`ALTER TABLE "agency_labels" DROP CONSTRAINT "FK_60c782f5f548d465d5c1735c3e6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5285ee5aa29d261dd12d741077"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ebfe8fa174b39ed82dd2a35201"`);
        await queryRunner.query(`DROP TABLE "agency_talent_groups_labels_agency_labels"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e0a5e5a50a225b5128214438bd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3cf2ff693e1cf2ee212e9a4bc7"`);
        await queryRunner.query(`DROP TABLE "opening_candidates_labels_agency_labels"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_89534a2578a6d160c0d019a429"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1d40c0a522f0c7b699ba3aed10"`);
        await queryRunner.query(`DROP TABLE "openings_labels_agency_labels"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ebf0923b5dba511ae4334e92e2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5ebbfd9026394292a4723a0466"`);
        await queryRunner.query(`DROP TABLE "assessments_labels_agency_labels"`);
        await queryRunner.query(`DROP TABLE "agency_labels"`);
    }

}
