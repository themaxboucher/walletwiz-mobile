ALTER TABLE "category" ADD COLUMN "starts_shared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "category" SET "starts_shared" = true WHERE "shared_id" IS NOT NULL;