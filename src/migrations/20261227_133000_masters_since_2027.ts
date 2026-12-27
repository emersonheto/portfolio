import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Content migration: the UFRGS texts live in the CMS, not in the repository.
// Every statement matches the exact previous text, so it does nothing on an empty
// database or where the content was already edited by hand in /admin.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "profile_locales" SET "long_description" = replace("long_description",
     'Soy alumno especial del Programa de Posgrado en Computación (PPGC) de la UFRGS, postulando a la maestría, y coautor de',
     'Mi posgrado es en Computación en la UFRGS (PPGC): alumno especial en 2026 y maestría desde 2027/1. También soy coautor de')
   WHERE "_locale" = 'es';
  UPDATE "profile_locales" SET "long_description" = replace("long_description",
     'Sou aluno especial do Programa de Pós-Graduação em Computação (PPGC) da UFRGS, candidatando-me ao mestrado, e coautor de',
     'Minha pós-graduação é em Computação na UFRGS (PPGC): aluno especial em 2026 e mestrado desde 2027/1. Também sou coautor de')
   WHERE "_locale" = 'pt';
  UPDATE "profile_locales" SET "long_description" = replace("long_description",
     'I am a special student at the Graduate Program in Computer Science (PPGC) of UFRGS, applying to the Master''s program, and co-author of',
     'My graduate studies are in Computer Science at UFRGS (PPGC): special student in 2026, Master''s since 2027/1. I am also co-author of')
   WHERE "_locale" = 'en';

  WITH "special" AS (
    SELECT "_parent_id" AS "id" FROM "education_locales"
    WHERE "_locale" = 'es' AND "degree" = 'Alumno especial — Programa de Posgrado en Computación (PPGC)'
      AND NOT EXISTS (SELECT 1 FROM "education_locales" WHERE "degree" = 'Maestría en Computación (PPGC)')
    LIMIT 1
  ), "masters" AS (
    INSERT INTO "education" ("start_date")
    SELECT '2027-03-01T00:00:00.000Z' FROM "special"
    RETURNING "id"
  )
  INSERT INTO "education_locales" ("institution", "degree", "_locale", "_parent_id")
  SELECT "l"."institution",
    CASE "l"."_locale"::text
      WHEN 'es' THEN 'Maestría en Computación (PPGC)'
      WHEN 'pt' THEN 'Mestrado em Computação (PPGC)'
      ELSE 'Master''s in Computer Science (PPGC)'
    END,
    "l"."_locale", "masters"."id"
  FROM "education_locales" "l"
  JOIN "special" ON "special"."id" = "l"."_parent_id"
  CROSS JOIN "masters";

  UPDATE "education" SET "end_date" = '2026-12-31T00:00:00.000Z', "updated_at" = now()
  WHERE "end_date" IS NULL AND "id" IN (
    SELECT "_parent_id" FROM "education_locales"
    WHERE "_locale" = 'es' AND "degree" = 'Alumno especial — Programa de Posgrado en Computación (PPGC)');

  UPDATE "education_locales" SET "description" = 'CMP263 Aprendizaje de Máquina (2026/2).'
   WHERE "description" = 'CMP263 Aprendizaje de Máquina (2026/2); postulando a la maestría en Computación.';
  UPDATE "education_locales" SET "description" = 'CMP263 Machine Learning (2026/2).'
   WHERE "description" IN (
     'CMP263 Machine Learning (2026/2); candidatando-me ao mestrado em Computação.',
     'CMP263 Machine Learning (2026/2); applying to the Master''s program in Computer Science.');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "profile_locales" SET "long_description" = replace("long_description",
     'Mi posgrado es en Computación en la UFRGS (PPGC): alumno especial en 2026 y maestría desde 2027/1. También soy coautor de',
     'Soy alumno especial del Programa de Posgrado en Computación (PPGC) de la UFRGS, postulando a la maestría, y coautor de')
   WHERE "_locale" = 'es';
  UPDATE "profile_locales" SET "long_description" = replace("long_description",
     'Minha pós-graduação é em Computação na UFRGS (PPGC): aluno especial em 2026 e mestrado desde 2027/1. Também sou coautor de',
     'Sou aluno especial do Programa de Pós-Graduação em Computação (PPGC) da UFRGS, candidatando-me ao mestrado, e coautor de')
   WHERE "_locale" = 'pt';
  UPDATE "profile_locales" SET "long_description" = replace("long_description",
     'My graduate studies are in Computer Science at UFRGS (PPGC): special student in 2026, Master''s since 2027/1. I am also co-author of',
     'I am a special student at the Graduate Program in Computer Science (PPGC) of UFRGS, applying to the Master''s program, and co-author of')
   WHERE "_locale" = 'en';

  DELETE FROM "education" WHERE "id" IN (
    SELECT "_parent_id" FROM "education_locales"
    WHERE "_locale" = 'es' AND "degree" = 'Maestría en Computación (PPGC)');

  UPDATE "education" SET "end_date" = NULL, "updated_at" = now()
  WHERE "end_date" = '2026-12-31T00:00:00.000Z' AND "id" IN (
    SELECT "_parent_id" FROM "education_locales"
    WHERE "_locale" = 'es' AND "degree" = 'Alumno especial — Programa de Posgrado en Computación (PPGC)');

  UPDATE "education_locales" SET "description" = 'CMP263 Aprendizaje de Máquina (2026/2); postulando a la maestría en Computación.'
   WHERE "_locale" = 'es' AND "description" = 'CMP263 Aprendizaje de Máquina (2026/2).';
  UPDATE "education_locales" SET "description" = 'CMP263 Machine Learning (2026/2); candidatando-me ao mestrado em Computação.'
   WHERE "_locale" = 'pt' AND "description" = 'CMP263 Machine Learning (2026/2).';
  UPDATE "education_locales" SET "description" = 'CMP263 Machine Learning (2026/2); applying to the Master''s program in Computer Science.'
   WHERE "_locale" = 'en' AND "description" = 'CMP263 Machine Learning (2026/2).';`)
}
