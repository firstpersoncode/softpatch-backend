import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitEntities1717162845414 implements MigrationInterface {
  name = 'InitEntities1717162845414';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auths" ("id" SERIAL NOT NULL, "code" character varying, "state" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "requested_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_22fc0631a651972ddc9c5a31090" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "signed_at" TIMESTAMP WITH TIME ZONE, "authId" integer, "userId" integer, CONSTRAINT "REL_9d9b039cb147f4917ea78bd748" UNIQUE ("authId"), CONSTRAINT "REL_57de40bc620f456c7311aa3a1e" UNIQUE ("userId"), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying NOT NULL, "password" character varying NOT NULL, "active" boolean NOT NULL DEFAULT true, "entity_role" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "registered_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "files" ("id" SERIAL NOT NULL, "storage" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6c16b9093a142e0e7613b04a3d9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "frameworks" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_23e178ce62668c9ce2036b7a3c2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_profiles" ("id" SERIAL NOT NULL, "name" character varying, "age" integer, "country" character varying, "job_title" character varying, "years_of_experience" integer, "nationality" character varying, "visibility" character varying, "preferences" character varying, "phonenumber" character varying, "linkedin" character varying, "about" character varying, "draft" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a8b7a6b3d2105ea3dc2c706f278" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_educations" ("id" SERIAL NOT NULL, "degree" character varying NOT NULL, "name" character varying NOT NULL, "start_year" character varying NOT NULL, "end_year" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_d556eab6efd71232e246ef165b6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_certifications" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "company" character varying, "year" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_aecddac3e3f16da1700d6fe261f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_experiences" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "company" character varying NOT NULL, "start_year" character varying NOT NULL, "end_year" character varying NOT NULL, "achievement" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "developerId" integer, CONSTRAINT "PK_4ce13ce97ac7280c436e4d3fbc5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developers" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "userId" integer, CONSTRAINT "REL_b1880ebda2d04ac5589bde3c35" UNIQUE ("profileId"), CONSTRAINT "REL_3cef899df27e32176b17ac7332" UNIQUE ("userId"), CONSTRAINT "PK_247719240b950bd26dec14bdd21" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_projects" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "custom_frameworks" jsonb NOT NULL DEFAULT '[]', "developerId" integer, CONSTRAINT "PK_0e6920c3506640dc62bc2cb18b1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_profiles" ("id" SERIAL NOT NULL, "name_of_person" character varying NOT NULL, "currency" character varying NOT NULL, "company_email" character varying NOT NULL, "country" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e3d8435f2fbb8f2133b4eb29e46" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_tests" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "link" character varying NOT NULL, "duration" character varying NOT NULL, "passing_score" character varying NOT NULL, "status" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "categoryId" integer, "agencyId" integer, CONSTRAINT "PK_b9e610ed312d7d7681520df80a0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_developers" ("id" SERIAL NOT NULL, "salary" character varying NOT NULL, "employment_status" character varying NOT NULL, "work_setup" character varying NOT NULL, "work_hours" character varying NOT NULL, "start_date" TIMESTAMP NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "agencyId" integer, CONSTRAINT "PK_c72f46347419400264cdc050dc3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_jobs" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "description" character varying NOT NULL, "salary_range" character varying NOT NULL, "years_of_experience" integer NOT NULL, "status" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "agencyId" integer, CONSTRAINT "PK_f1d35d4ccf02b254d7d631c3cdf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agencies" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "userId" integer, CONSTRAINT "REL_ae0789a5d97c561f1014d24e88" UNIQUE ("profileId"), CONSTRAINT "REL_814f782253240dddd578be5f99" UNIQUE ("userId"), CONSTRAINT "PK_8ab1f1f53f56c8255b0d7e68b28" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_trainings" ("id" SERIAL NOT NULL, "title" character varying NOT NULL, "link" character varying NOT NULL, "duration" character varying NOT NULL, "status" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "categoryId" integer, "agencyId" integer, CONSTRAINT "PK_560af84fbb874c2264b45c8da73" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "admin_profiles" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_89c52edc2b9c2178f1acd127f3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "admins" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "profileId" integer, "userId" integer, CONSTRAINT "REL_ffc67b817cd33c2d1d1399fd7f" UNIQUE ("profileId"), CONSTRAINT "REL_420cf6d31487d2f341b40d52e3" UNIQUE ("userId"), CONSTRAINT "PK_e3b38270c97a854c48d2e80874e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "developer_projects_frameworks_frameworks" ("developerProjectsId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_171c922dedb7bea0cbadc604e36" PRIMARY KEY ("developerProjectsId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c32f21bff4dbd5038a789c5f20" ON "developer_projects_frameworks_frameworks" ("developerProjectsId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8b2c2d0b98deb2e877adb31d7a" ON "developer_projects_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_developers_tests_agency_tests" ("agencyDevelopersId" integer NOT NULL, "agencyTestsId" integer NOT NULL, CONSTRAINT "PK_55de01272821f025febb6a14496" PRIMARY KEY ("agencyDevelopersId", "agencyTestsId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3e1f0b145f325d16a4e2dffb3d" ON "agency_developers_tests_agency_tests" ("agencyDevelopersId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6fe1be176e9632598ce98eb330" ON "agency_developers_tests_agency_tests" ("agencyTestsId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_developers_trainings_agency_trainings" ("agencyDevelopersId" integer NOT NULL, "agencyTrainingsId" integer NOT NULL, CONSTRAINT "PK_674b6fbd30f71cf15bd27e56f7f" PRIMARY KEY ("agencyDevelopersId", "agencyTrainingsId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_680efd464490bc60b174ca9070" ON "agency_developers_trainings_agency_trainings" ("agencyDevelopersId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_29d6870eae02f7bba8d6933e55" ON "agency_developers_trainings_agency_trainings" ("agencyTrainingsId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "agency_developers_frameworks_frameworks" ("agencyDevelopersId" integer NOT NULL, "frameworksId" integer NOT NULL, CONSTRAINT "PK_a141639cb5e02770777b146eafb" PRIMARY KEY ("agencyDevelopersId", "frameworksId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ee60ef514fd6794fb08693142" ON "agency_developers_frameworks_frameworks" ("agencyDevelopersId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5df7a1704c9796b66a59c2420b" ON "agency_developers_frameworks_frameworks" ("frameworksId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_9d9b039cb147f4917ea78bd748a" FOREIGN KEY ("authId") REFERENCES "auths"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" ADD CONSTRAINT "FK_399534513fde7da175922ba0513" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" ADD CONSTRAINT "FK_dd4b80eeaded67f863b05e344fa" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" ADD CONSTRAINT "FK_956a23e86aa22c5adb5c4ecb6b8" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351" FOREIGN KEY ("profileId") REFERENCES "developer_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" ADD CONSTRAINT "FK_3cef899df27e32176b17ac73320" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" ADD CONSTRAINT "FK_9185df40cdaff9c0c81854783a0" FOREIGN KEY ("developerId") REFERENCES "developers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" ADD CONSTRAINT "FK_ba5811ba4419ed4bc5b528a0f8a" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" ADD CONSTRAINT "FK_a34c384db1d93c008a4adc8d742" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" ADD CONSTRAINT "FK_903c2d44c23b78619d4ca5196bc" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" ADD CONSTRAINT "FK_d4ad5a77a9e13b1a4dd4a6f513a" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_ae0789a5d97c561f1014d24e88f" FOREIGN KEY ("profileId") REFERENCES "agency_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD CONSTRAINT "FK_814f782253240dddd578be5f998" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" ADD CONSTRAINT "FK_3ce347b67647df397d3dc2d9e5d" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" ADD CONSTRAINT "FK_4c5a1f9eb6c02efd7f3893e657c" FOREIGN KEY ("agencyId") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" ADD CONSTRAINT "FK_ffc67b817cd33c2d1d1399fd7fa" FOREIGN KEY ("profileId") REFERENCES "admin_profiles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" ADD CONSTRAINT "FK_420cf6d31487d2f341b40d52e37" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" ADD CONSTRAINT "FK_c32f21bff4dbd5038a789c5f20c" FOREIGN KEY ("developerProjectsId") REFERENCES "developer_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" ADD CONSTRAINT "FK_8b2c2d0b98deb2e877adb31d7a5" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_tests_agency_tests" ADD CONSTRAINT "FK_3e1f0b145f325d16a4e2dffb3d9" FOREIGN KEY ("agencyDevelopersId") REFERENCES "agency_developers"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_tests_agency_tests" ADD CONSTRAINT "FK_6fe1be176e9632598ce98eb330d" FOREIGN KEY ("agencyTestsId") REFERENCES "agency_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_trainings_agency_trainings" ADD CONSTRAINT "FK_680efd464490bc60b174ca90704" FOREIGN KEY ("agencyDevelopersId") REFERENCES "agency_developers"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_trainings_agency_trainings" ADD CONSTRAINT "FK_29d6870eae02f7bba8d6933e55c" FOREIGN KEY ("agencyTrainingsId") REFERENCES "agency_trainings"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_frameworks_frameworks" ADD CONSTRAINT "FK_5ee60ef514fd6794fb08693142c" FOREIGN KEY ("agencyDevelopersId") REFERENCES "agency_developers"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_frameworks_frameworks" ADD CONSTRAINT "FK_5df7a1704c9796b66a59c2420ba" FOREIGN KEY ("frameworksId") REFERENCES "frameworks"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    // seed frameworks
    await queryRunner.query(`
        INSERT INTO frameworks (name) VALUES
        ('JavaScript'),
        ('Python'),
        ('Java'),
        ('Ruby'),
        ('PHP'),
        ('C#'),
        ('Go'),
        ('Swift'),
        ('Kotlin'),
        ('Rust'),
        ('TypeScript'),
        ('Scala'),
        ('Perl'),
        ('Haskell'),
        ('Elixir'),
        ('Clojure'),
        ('Dart'),
        ('Crystal'),
        ('Julia'),
        ('Lua'),
        ('Objective-C'),
        ('C++'),
        ('C'),
        ('Assembly'),
        ('SQL'),
        ('Visual Basic'),
        ('COBOL'),
        ('Node.js'),
        ('React.js'),
        ('Angular'),
        ('Vue.js'),
        ('Express.js'),
        ('Django'),
        ('Flask'),
        ('FastAPI'),
        ('Pyramid'),
        ('Tornado'),
        ('Spring Boot'),
        ('JavaServer Faces (JSF)'),
        ('Play Framework'),
        ('Struts'),
        ('Dropwizard'),
        ('Ruby on Rails'),
        ('Sinatra'),
        ('Padrino'),
        ('Cuba'),
        ('Laravel'),
        ('Symfony'),
        ('CodeIgniter'),
        ('CakePHP'),
        ('Zend Framework'),
        ('.NET Core'),
        ('ASP.NET MVC'),
        ('ASP.NET Core'),
        ('Nancy'),
        ('ServiceStack'),
        ('Gin'),
        ('Echo'),
        ('Beego'),
        ('Revel'),
        ('Fiber'),
        ('Vapor'),
        ('Kitura'),
        ('Perfect'),
        ('Zewo'),
        ('Spring Boot'),
        ('Ktor'),
        ('Vert.x'),
        ('Spark'),
        ('Jooby'),
        ('Rocket'),
        ('Actix Web'),
        ('Tide'),
        ('Warp'),
        ('NestJS'),
        ('Angular'),
        ('React Native'),
        ('Vue.js'),
        ('Express.js'),
        ('Play Framework'),
        ('Lift'),
        ('Scalatra'),
        ('Finatra'),
        ('Dancer'),
        ('Mojolicious'),
        ('Catalyst'),
        ('Yesod'),
        ('Happstack'),
        ('Scotty'),
        ('Spock'),
        ('Phoenix'),
        ('Luminus'),
        ('Ring'),
        ('Pedestal'),
        ('Flutter'),
        ('Aqueduct'),
        ('Kemal'),
        ('Amber'),
        ('Lucky'),
        ('Genie'),
        ('Lapis'),
        ('Cocoa Touch'),
        ('Cocoa'),
        ('Qt'),
        ('Boost'),
        ('CGI'),
        ('FastCGI');
    `);

    await queryRunner.query(`
        WITH duplicates_cte AS (
            SELECT id,
                ROW_NUMBER() OVER (PARTITION BY name ORDER BY id DESC) AS rn
            FROM frameworks
            WHERE name IN (
                SELECT name
                FROM frameworks
                GROUP BY name
                HAVING COUNT(*) > 1
            )
        )
        DELETE FROM frameworks
        WHERE id IN (SELECT id FROM duplicates_cte WHERE rn > 1);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agency_developers_frameworks_frameworks" DROP CONSTRAINT "FK_5df7a1704c9796b66a59c2420ba"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_frameworks_frameworks" DROP CONSTRAINT "FK_5ee60ef514fd6794fb08693142c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_trainings_agency_trainings" DROP CONSTRAINT "FK_29d6870eae02f7bba8d6933e55c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_trainings_agency_trainings" DROP CONSTRAINT "FK_680efd464490bc60b174ca90704"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_tests_agency_tests" DROP CONSTRAINT "FK_6fe1be176e9632598ce98eb330d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers_tests_agency_tests" DROP CONSTRAINT "FK_3e1f0b145f325d16a4e2dffb3d9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" DROP CONSTRAINT "FK_8b2c2d0b98deb2e877adb31d7a5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects_frameworks_frameworks" DROP CONSTRAINT "FK_c32f21bff4dbd5038a789c5f20c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" DROP CONSTRAINT "FK_420cf6d31487d2f341b40d52e37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "admins" DROP CONSTRAINT "FK_ffc67b817cd33c2d1d1399fd7fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" DROP CONSTRAINT "FK_4c5a1f9eb6c02efd7f3893e657c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_trainings" DROP CONSTRAINT "FK_3ce347b67647df397d3dc2d9e5d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_814f782253240dddd578be5f998"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agencies" DROP CONSTRAINT "FK_ae0789a5d97c561f1014d24e88f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_jobs" DROP CONSTRAINT "FK_d4ad5a77a9e13b1a4dd4a6f513a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_developers" DROP CONSTRAINT "FK_903c2d44c23b78619d4ca5196bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" DROP CONSTRAINT "FK_a34c384db1d93c008a4adc8d742"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agency_tests" DROP CONSTRAINT "FK_ba5811ba4419ed4bc5b528a0f8a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_projects" DROP CONSTRAINT "FK_9185df40cdaff9c0c81854783a0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_3cef899df27e32176b17ac73320"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developers" DROP CONSTRAINT "FK_b1880ebda2d04ac5589bde3c351"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_experiences" DROP CONSTRAINT "FK_956a23e86aa22c5adb5c4ecb6b8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_certifications" DROP CONSTRAINT "FK_dd4b80eeaded67f863b05e344fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "developer_educations" DROP CONSTRAINT "FK_399534513fde7da175922ba0513"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_9d9b039cb147f4917ea78bd748a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5df7a1704c9796b66a59c2420b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5ee60ef514fd6794fb08693142"`,
    );
    await queryRunner.query(
      `DROP TABLE "agency_developers_frameworks_frameworks"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_29d6870eae02f7bba8d6933e55"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_680efd464490bc60b174ca9070"`,
    );
    await queryRunner.query(
      `DROP TABLE "agency_developers_trainings_agency_trainings"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6fe1be176e9632598ce98eb330"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3e1f0b145f325d16a4e2dffb3d"`,
    );
    await queryRunner.query(
      `DROP TABLE "agency_developers_tests_agency_tests"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8b2c2d0b98deb2e877adb31d7a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c32f21bff4dbd5038a789c5f20"`,
    );
    await queryRunner.query(
      `DROP TABLE "developer_projects_frameworks_frameworks"`,
    );
    await queryRunner.query(`DROP TABLE "admins"`);
    await queryRunner.query(`DROP TABLE "admin_profiles"`);
    await queryRunner.query(`DROP TABLE "agency_trainings"`);
    await queryRunner.query(`DROP TABLE "agencies"`);
    await queryRunner.query(`DROP TABLE "agency_jobs"`);
    await queryRunner.query(`DROP TABLE "agency_developers"`);
    await queryRunner.query(`DROP TABLE "agency_tests"`);
    await queryRunner.query(`DROP TABLE "agency_profiles"`);
    await queryRunner.query(`DROP TABLE "developer_projects"`);
    await queryRunner.query(`DROP TABLE "developers"`);
    await queryRunner.query(`DROP TABLE "developer_experiences"`);
    await queryRunner.query(`DROP TABLE "developer_certifications"`);
    await queryRunner.query(`DROP TABLE "developer_educations"`);
    await queryRunner.query(`DROP TABLE "developer_profiles"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "frameworks"`);
    await queryRunner.query(`DROP TABLE "files"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP TABLE "auths"`);
  }
}
