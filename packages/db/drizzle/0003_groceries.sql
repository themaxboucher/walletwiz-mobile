ALTER TABLE "category" ADD COLUMN "is_groceries" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "category" SET "is_groceries" = true WHERE lower("name") = 'groceries';
