INSERT INTO "Hours" ("day", "start", "end")
SELECT day, 0, 1440 FROM generate_series(0, 6) AS day
ON CONFLICT ("day") DO UPDATE SET "start" = 0, "end" = 1440;

ALTER TABLE "Hours" ADD CONSTRAINT "Hours_all_day"
CHECK ("start" = 0 AND "end" = 1440);
